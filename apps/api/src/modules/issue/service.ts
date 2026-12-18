import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import { attachment, comment, issue, user as userTable } from "@/db/tables";
import { isUuid } from "@/lib/is-uuid";
import { one } from "@/lib/one";
import { requireTitle } from "@/lib/require-title";
import { FileService } from "@/modules/file/service";
import type { IssueModel } from "@/modules/issue/model";
import { JobService } from "@/modules/job/service";
import { NotificationService } from "@/modules/notification/service";
import { OrganizationService } from "@/modules/organization/service";
import { ProjectService } from "@/modules/project/service";
import { StatusService } from "@/modules/status/service";
import { TeamService } from "@/modules/team/service";
import { TelegramService } from "@/modules/telegram/service";

const issueColumns = {
  id: issue.id,
  title: issue.title,
  description: issue.description,
  statusId: issue.statusId,
  assigneeId: issue.assigneeId,
  projectId: issue.projectId,
  teamId: issue.teamId,
};

/** 422 unless each id given (null and undefined skip the check) fits the team's issues. */
async function checkLinks(
  organizationId: string,
  teamId: string,
  ids: {
    assigneeId?: string | null;
    projectId?: string | null;
    statusId?: string | null;
  }
) {
  if (
    ids.assigneeId !== null &&
    ids.assigneeId !== undefined &&
    !(await OrganizationService.isMember(organizationId, ids.assigneeId))
  ) {
    throw status(422, "Assignee is not an organization member");
  }
  if (
    ids.projectId !== null &&
    ids.projectId !== undefined &&
    !(await ProjectService.hasTeam(ids.projectId, teamId))
  ) {
    throw status(422, "Project does not include this team");
  }
  if (
    ids.statusId !== null &&
    ids.statusId !== undefined &&
    !(await StatusService.isTeamStatus(teamId, ids.statusId))
  ) {
    throw status(422, "Unknown status");
  }
}

/** The issue of a team the user can open; 404 otherwise. */
async function findIssue(
  organizationId: string,
  teamId: string,
  issueId: string,
  userId: string
) {
  const found = await TeamService.find(organizationId, teamId, userId);
  const [row] = isUuid(issueId)
    ? await db
        .select({
          id: issue.id,
          title: issue.title,
          description: issue.description,
        })
        .from(issue)
        .where(and(eq(issue.id, issueId), eq(issue.teamId, found.id)))
        .limit(1)
    : [];
  if (!row) {
    throw status(404, "Not Found");
  }
  return row;
}

const UNLINKED_FILE_GRACE_MS = 60 * 60 * 1000;

export abstract class IssueService {
  static async create(
    organizationId: string,
    teamId: string,
    userId: string,
    body: IssueModel["createBody"]
  ) {
    const found = await TeamService.find(organizationId, teamId, userId);
    const title = requireTitle(body.title);
    const description = body.description?.trim() ? body.description : null;
    // Assigned to the creator unless the body says otherwise (null = unassigned).
    const assigneeId = body.assigneeId === undefined ? userId : body.assigneeId;
    const projectId = body.projectId ?? null;
    const statusId = body.statusId ?? null;
    await checkLinks(organizationId, found.id, {
      assigneeId,
      projectId,
      statusId,
    });
    const created = one(
      await db
        .insert(issue)
        .values({
          title,
          description,
          teamId: found.id,
          creatorId: userId,
          assigneeId,
          projectId,
          statusId,
          // New issues go last.
          position: sql`(SELECT coalesce(max(${issue.position}), -1) + 1 FROM ${issue})`,
        })
        .returning(issueColumns)
    );
    // Not awaited: Telegram being slow or down must not delay or fail the creation.
    void TelegramService.notifyIssueCreated(organizationId, created).catch(
      (err) =>
        console.error(
          "Telegram notify failed:",
          err instanceof Error ? err.message : err
        )
    );
    await NotificationService.notifyMembers(organizationId, found.id, {
      type: "issue_created",
      title: created.title,
      url: `/${organizationId}/${found.id}/${created.id}`,
    });
    return created;
  }

  /** The listed issues swap the positions they already hold, so the team's other issues keep their place. */
  static async reorder(
    organizationId: string,
    teamId: string,
    userId: string,
    body: IssueModel["orderBody"]
  ) {
    const found = await TeamService.find(organizationId, teamId, userId);
    if (new Set(body.ids).size !== body.ids.length) {
      throw status(422, "Duplicate ids");
    }
    const { statusId } = body;
    if (
      statusId !== null &&
      statusId !== undefined &&
      !(await StatusService.isTeamStatus(found.id, statusId))
    ) {
      throw status(422, "Unknown status");
    }
    const rows = body.ids.length
      ? await db
          .select({ position: issue.position })
          .from(issue)
          .where(and(eq(issue.teamId, found.id), inArray(issue.id, body.ids)))
      : [];
    if (rows.length !== body.ids.length) {
      throw status(422, "Unknown issue");
    }
    const positions = rows.map((r) => r.position).sort((a, b) => a - b);
    await db.transaction(async (tx) => {
      await Promise.all(
        body.ids.map((id, i) =>
          tx
            .update(issue)
            .set({ position: positions[i], statusId })
            .where(eq(issue.id, id))
        )
      );
    });
  }

  static async get(
    organizationId: string,
    teamId: string,
    issueId: string,
    userId: string
  ) {
    const found = await findIssue(organizationId, teamId, issueId, userId);
    return one(
      await db
        .select(issueColumns)
        .from(issue)
        .where(eq(issue.id, found.id))
        .limit(1)
    );
  }

  /** Only the fields in the body change (undefined = keep); null clears. */
  static async update(
    organizationId: string,
    teamId: string,
    issueId: string,
    userId: string,
    body: IssueModel["updateBody"]
  ) {
    const found = await TeamService.find(organizationId, teamId, userId);
    if (!isUuid(issueId)) {
      throw status(404, "Not Found");
    }
    const title =
      body.title === undefined ? undefined : requireTitle(body.title);
    let description: string | null | undefined;
    if (body.description !== undefined) {
      description = body.description.trim() ? body.description : null;
    }
    const { statusId, assigneeId, projectId } = body;
    await checkLinks(organizationId, found.id, {
      assigneeId,
      projectId,
      statusId,
    });
    const before = await findIssue(organizationId, teamId, issueId, userId);
    const [updated] = await db
      .update(issue)
      // updatedAt keeps the set non-empty when the body changes nothing.
      .set({
        title,
        description,
        statusId,
        assigneeId,
        projectId,
        updatedAt: new Date(),
      })
      .where(eq(issue.id, before.id))
      .returning(issueColumns);
    if (!updated) {
      throw status(404, "Not Found");
    }
    if (description !== undefined) {
      // Deleted an hour later, and only if nothing links them then, so undo or cut-and-paste can bring the link back.
      const runAfter = new Date(Date.now() + UNLINKED_FILE_GRACE_MS);
      await JobService.enqueue(
        "delete-unlinked-file",
        FileService.unlinked(
          organizationId,
          before.description,
          description
        ).map((fileId) => ({ organizationId, fileId })),
        runAfter
      );
    }
    return updated;
  }

  static async listComments(
    organizationId: string,
    teamId: string,
    issueId: string,
    userId: string
  ) {
    const found = await findIssue(organizationId, teamId, issueId, userId);
    return db
      .select({
        id: comment.id,
        body: comment.body,
        createdAt: comment.createdAt,
        userId: userTable.id,
        userName: userTable.name,
      })
      .from(comment)
      .innerJoin(userTable, eq(comment.userId, userTable.id))
      .where(eq(comment.issueId, found.id))
      .orderBy(asc(comment.createdAt), asc(comment.id));
  }

  static async addComment(
    organizationId: string,
    teamId: string,
    issueId: string,
    userId: string,
    body: string
  ) {
    const found = await findIssue(organizationId, teamId, issueId, userId);
    const text = body.trim();
    if (!text) {
      throw status(422, "Comment is required");
    }
    const created = one(
      await db
        .insert(comment)
        .values({ body: text, issueId: found.id, userId })
        .returning({
          id: comment.id,
          body: comment.body,
          createdAt: comment.createdAt,
        })
    );
    await NotificationService.notifyMembers(organizationId, teamId, {
      type: "comment_created",
      title: found.title,
      url: `/${organizationId}/${teamId}/${found.id}#comment-${created.id}`,
    });
    // MCP's in-process user carries only an id, so read the name.
    const [author] = await db
      .select({ name: userTable.name })
      .from(userTable)
      .where(eq(userTable.id, userId))
      .limit(1);
    return { ...created, userId, userName: author?.name ?? "" };
  }

  static async listAttachments(
    organizationId: string,
    teamId: string,
    issueId: string,
    userId: string
  ) {
    const found = await findIssue(organizationId, teamId, issueId, userId);
    return db
      .select({
        id: attachment.id,
        name: attachment.name,
        size: attachment.size,
        createdAt: attachment.createdAt,
      })
      .from(attachment)
      .where(eq(attachment.issueId, found.id))
      .orderBy(asc(attachment.createdAt), asc(attachment.id));
  }

  static async addAttachments(
    organizationId: string,
    teamId: string,
    issueId: string,
    userId: string,
    files: File[]
  ) {
    const found = await findIssue(organizationId, teamId, issueId, userId);
    const uploaded = await Promise.all(
      files.map(async (file) => ({
        id: (await FileService.upload(organizationId, userId, file)).id,
        issueId: found.id,
        userId,
        name: file.name,
        size: file.size,
      }))
    );
    return db.insert(attachment).values(uploaded).returning({
      id: attachment.id,
      name: attachment.name,
      size: attachment.size,
      createdAt: attachment.createdAt,
    });
  }

  static async removeAttachment(
    organizationId: string,
    teamId: string,
    issueId: string,
    attachmentId: string,
    userId: string
  ) {
    const found = await findIssue(organizationId, teamId, issueId, userId);
    const [removed] = await db
      .delete(attachment)
      .where(
        and(eq(attachment.id, attachmentId), eq(attachment.issueId, found.id))
      )
      .returning({ id: attachment.id });
    if (!removed) {
      throw status(404, "Not Found");
    }
    await FileService.remove(organizationId, removed.id, userId);
  }
}
