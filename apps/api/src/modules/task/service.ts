import {
  and,
  asc,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  sql,
} from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import {
  attachment,
  comment,
  organization,
  task,
  user as userTable,
} from "@/db/tables";
import { isUuid } from "@/lib/is-uuid";
import { one } from "@/lib/one";
import { requireTitle } from "@/lib/require-title";
import { FileService } from "@/modules/file/service";
import { JobService } from "@/modules/job/service";
import { NotificationService } from "@/modules/notification/service";
import { OrganizationService } from "@/modules/organization/service";
import { ProjectService } from "@/modules/project/service";
import { StatusService } from "@/modules/status/service";
import type { TaskModel } from "@/modules/task/model";
import { TeamService } from "@/modules/team/service";
import { TelegramService } from "@/modules/telegram/service";

const taskColumns = {
  id: task.id,
  title: task.title,
  description: task.description,
  statusId: task.statusId,
  assigneeId: task.assigneeId,
  projectId: task.projectId,
  teamId: task.teamId,
  deadEnds: task.deadEnds,
  findings: task.findings,
};

/** Empty text clears the field; undefined keeps it. */
function textOrNull(value: string | undefined) {
  return value === undefined ? undefined : value.trim() || null;
}

/** 422 unless each id given (null and undefined skip the check) fits the team's tasks. */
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

/** The task of a team the user can open; 404 otherwise. */
async function findTask(
  organizationId: string,
  teamId: string,
  taskId: string,
  userId: string
) {
  const found = await TeamService.find(organizationId, teamId, userId);
  const [row] = isUuid(taskId)
    ? await db
        .select({
          id: task.id,
          title: task.title,
          description: task.description,
        })
        .from(task)
        .where(and(eq(task.id, taskId), eq(task.teamId, found.id)))
        .limit(1)
    : [];
  if (!row) {
    throw status(404, "Not Found");
  }
  return row;
}

/** The user's own task: created by them and not in a team; 404 otherwise. */
async function findPersonalTask(taskId: string, userId: string) {
  const [row] = isUuid(taskId)
    ? await db
        .select({ id: task.id, organizationId: task.organizationId })
        .from(task)
        .where(
          and(
            eq(task.id, taskId),
            eq(task.creatorId, userId),
            isNull(task.teamId)
          )
        )
        .limit(1)
    : [];
  if (!row) {
    throw status(404, "Not Found");
  }
  return row;
}

const personalColumns = { ...taskColumns, organizationId: task.organizationId };

const UNLINKED_FILE_GRACE_MS = 60 * 60 * 1000;

export abstract class TaskService {
  static async create(
    organizationId: string,
    teamId: string,
    userId: string,
    body: TaskModel["createBody"]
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
        .insert(task)
        .values({
          title,
          description,
          teamId: found.id,
          organizationId: found.organizationId,
          creatorId: userId,
          assigneeId,
          projectId,
          statusId,
          // New tasks go last.
          position: sql`(SELECT coalesce(max(${task.position}), -1) + 1 FROM ${task})`,
        })
        .returning(taskColumns)
    );
    // Not awaited: Telegram being slow or down must not delay or fail the creation.
    void TelegramService.notifyTaskCreated(organizationId, {
      ...created,
      teamId: found.id,
    }).catch((err) =>
      console.error(
        "Telegram notify failed:",
        err instanceof Error ? err.message : err
      )
    );
    await NotificationService.notifyMembers(organizationId, found.id, {
      type: "task_created",
      title: created.title,
      url: `/${organizationId}/${found.id}/${created.id}`,
    });
    return created;
  }

  /** The user's personal tasks, each with its organization's title if one is picked. */
  static listPersonal(userId: string) {
    return db
      .select({
        ...personalColumns,
        organizationTitle: organization.title,
        assigneeName: userTable.name,
      })
      .from(task)
      .leftJoin(organization, eq(task.organizationId, organization.id))
      .leftJoin(userTable, eq(task.assigneeId, userTable.id))
      .where(and(eq(task.creatorId, userId), isNull(task.teamId)))
      .orderBy(asc(task.createdAt), asc(task.id));
  }

  /** Always assigned to its creator. */
  static async createPersonal(
    userId: string,
    body: TaskModel["personalCreateBody"]
  ) {
    return one(
      await db
        .insert(task)
        .values({
          title: requireTitle(body.title),
          description: body.description?.trim() ? body.description : null,
          creatorId: userId,
          assigneeId: userId,
          position: sql`(SELECT coalesce(max(${task.position}), -1) + 1 FROM ${task})`,
        })
        .returning(personalColumns)
    );
  }

  static async getPersonal(taskId: string, userId: string) {
    const found = await findPersonalTask(taskId, userId);
    return one(
      await db
        .select({
          ...personalColumns,
          organizationTitle: organization.title,
          assigneeName: userTable.name,
        })
        .from(task)
        .leftJoin(organization, eq(task.organizationId, organization.id))
        .leftJoin(userTable, eq(task.assigneeId, userTable.id))
        .where(eq(task.id, found.id))
        .limit(1)
    );
  }

  /**
   * Only the fields in the body change. Picks the organization, then a team of it;
   * a team (of the picked or given organization) moves the task into it.
   */
  static async updatePersonal(
    taskId: string,
    userId: string,
    body: TaskModel["personalUpdateBody"]
  ) {
    const found = await findPersonalTask(taskId, userId);
    const organizationId = body.organizationId ?? found.organizationId;
    let teamId: string | undefined;
    if (body.teamId !== undefined) {
      if (!organizationId) {
        throw status(422, "Pick an organization first");
      }
      teamId = (await TeamService.find(organizationId, body.teamId, userId)).id;
    } else if (body.organizationId !== undefined) {
      await OrganizationService.find(body.organizationId, userId);
    }
    const title =
      body.title === undefined ? undefined : requireTitle(body.title);
    let description: string | null | undefined;
    if (body.description !== undefined) {
      description = body.description.trim() ? body.description : null;
    }
    // shortcut: files unlinked from a personal description stay in storage (their organization is the page's, not the task's); clean up like team tasks if storage grows.
    return one(
      await db
        .update(task)
        .set({
          title,
          description,
          organizationId,
          teamId,
          updatedAt: new Date(),
        })
        .where(eq(task.id, found.id))
        .returning(personalColumns)
    );
  }

  /** The listed tasks swap the positions they already hold, so the team's other tasks keep their place. */
  static async reorder(
    organizationId: string,
    teamId: string,
    userId: string,
    body: TaskModel["orderBody"]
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
          .select({ position: task.position })
          .from(task)
          .where(and(eq(task.teamId, found.id), inArray(task.id, body.ids)))
      : [];
    if (rows.length !== body.ids.length) {
      throw status(422, "Unknown task");
    }
    const positions = rows.map((r) => r.position).sort((a, b) => a - b);
    await db.transaction(async (tx) => {
      await Promise.all(
        body.ids.map((id, i) =>
          tx
            .update(task)
            .set({ position: positions[i], statusId })
            .where(eq(task.id, id))
        )
      );
    });
  }

  static async get(
    organizationId: string,
    teamId: string,
    taskId: string,
    userId: string
  ) {
    const found = await findTask(organizationId, teamId, taskId, userId);
    return one(
      await db
        .select(taskColumns)
        .from(task)
        .where(eq(task.id, found.id))
        .limit(1)
    );
  }

  /** Only the fields in the body change (undefined = keep); null clears. */
  static async update(
    organizationId: string,
    teamId: string,
    taskId: string,
    userId: string,
    body: TaskModel["updateBody"]
  ) {
    const found = await TeamService.find(organizationId, teamId, userId);
    if (!isUuid(taskId)) {
      throw status(404, "Not Found");
    }
    const title =
      body.title === undefined ? undefined : requireTitle(body.title);
    let description: string | null | undefined;
    if (body.description !== undefined) {
      description = body.description.trim() ? body.description : null;
    }
    const { statusId, assigneeId, projectId } = body;
    const deadEnds = textOrNull(body.deadEnds);
    const findings = textOrNull(body.findings);
    await checkLinks(organizationId, found.id, {
      assigneeId,
      projectId,
      statusId,
    });
    const before = await findTask(organizationId, teamId, taskId, userId);
    const [updated] = await db
      .update(task)
      // updatedAt keeps the set non-empty when the body changes nothing.
      .set({
        title,
        description,
        statusId,
        assigneeId,
        projectId,
        deadEnds,
        findings,
        updatedAt: new Date(),
      })
      .where(eq(task.id, before.id))
      .returning(taskColumns);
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

  /** The organization's team tasks matching `q` (web search syntax), best first. */
  static async search(organizationId: string, userId: string, q: string) {
    const found = await OrganizationService.find(organizationId, userId);
    const query = sql`websearch_to_tsquery('russian', ${q})`;
    return db
      .select(taskColumns)
      .from(task)
      .where(
        and(
          eq(task.organizationId, found.id),
          isNotNull(task.teamId),
          sql`${task.searchVector} @@ ${query}`
        )
      )
      .orderBy(
        desc(sql`ts_rank(${task.searchVector}, ${query})`),
        desc(task.updatedAt)
      )
      .limit(20);
  }

  static async listComments(
    organizationId: string,
    teamId: string,
    taskId: string,
    userId: string
  ) {
    const found = await findTask(organizationId, teamId, taskId, userId);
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
      .where(eq(comment.taskId, found.id))
      .orderBy(asc(comment.createdAt), asc(comment.id));
  }

  static async addComment(
    organizationId: string,
    teamId: string,
    taskId: string,
    userId: string,
    body: string
  ) {
    const found = await findTask(organizationId, teamId, taskId, userId);
    const text = body.trim();
    if (!text) {
      throw status(422, "Comment is required");
    }
    const created = one(
      await db
        .insert(comment)
        .values({ body: text, taskId: found.id, userId })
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
    taskId: string,
    userId: string
  ) {
    const found = await findTask(organizationId, teamId, taskId, userId);
    return db
      .select({
        id: attachment.id,
        name: attachment.name,
        size: attachment.size,
        createdAt: attachment.createdAt,
      })
      .from(attachment)
      .where(eq(attachment.taskId, found.id))
      .orderBy(asc(attachment.createdAt), asc(attachment.id));
  }

  static async addAttachments(
    organizationId: string,
    teamId: string,
    taskId: string,
    userId: string,
    files: File[]
  ) {
    const found = await findTask(organizationId, teamId, taskId, userId);
    const uploaded = await Promise.all(
      files.map(async (file) => ({
        id: (await FileService.upload(organizationId, userId, file)).id,
        taskId: found.id,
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
    taskId: string,
    attachmentId: string,
    userId: string
  ) {
    const found = await findTask(organizationId, teamId, taskId, userId);
    const [removed] = await db
      .delete(attachment)
      .where(
        and(eq(attachment.id, attachmentId), eq(attachment.taskId, found.id))
      )
      .returning({ id: attachment.id });
    if (!removed) {
      throw status(404, "Not Found");
    }
    await FileService.remove(organizationId, removed.id, userId);
  }
}
