import { s3 } from "bun";
import { Elysia, t } from "elysia";
import { and, asc, count, desc, eq, inArray, isNull, notInArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  comment,
  document,
  folder,
  issue,
  notification,
  project,
  projectTeam,
  status as statusTable,
  team,
  user as userTable,
  workspace,
  workspaceMembership,
} from "@/db/tables";
import { auth } from "@/lib/auth";
import { internalUser } from "@/lib/internal-user";
import {
  createLinkUrl,
  getLinkedChat,
  notifyIssueCreated,
  unlinkTarget,
  type ChatTarget,
} from "@/lib/telegram";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Kanban columns every new team starts with, in board order. */
const DEFAULT_STATUSES = ["Backlog", "Todo", "In Progress", "Done", "Canceled"];

function isUuid(value: string) {
  return UUID_RE.test(value);
}

/** File ids of this workspace's uploads linked from `markdown`. */
function linkedFileIds(workspaceId: string, markdown: string | null) {
  const re = new RegExp(`/api/workspace/${workspaceId}/file/([0-9a-f-]{36})`, "gi");
  return new Set(Array.from(markdown?.matchAll(re) ?? [], (m) => m[1]!));
}

/** Joins `workspaceMembership` for `userId`, so only members' workspaces match. */
function isMember(userId: string) {
  return and(
    eq(workspaceMembership.workspaceId, workspace.id),
    eq(workspaceMembership.userId, userId),
  );
}

async function findMemberWorkspace(workspaceId: string, userId: string) {
  if (!isUuid(workspaceId)) return null;
  const [row] = await db
    .select({ id: workspace.id, title: workspace.title })
    .from(workspace)
    .innerJoin(workspaceMembership, isMember(userId))
    .where(eq(workspace.id, workspaceId))
    .limit(1);
  return row ?? null;
}

/** Whether `userId` belongs to the workspace; an issue's assignee must. */
async function isWorkspaceMember(workspaceId: string, userId: string) {
  const [row] = await db
    .select({ userId: workspaceMembership.userId })
    .from(workspaceMembership)
    .where(
      and(eq(workspaceMembership.workspaceId, workspaceId), eq(workspaceMembership.userId, userId)),
    )
    .limit(1);
  return Boolean(row);
}

/** Whether every id in `teamIds` (no repeats) is a team of the workspace. */
async function areWorkspaceTeams(workspaceId: string, teamIds: string[]) {
  if (new Set(teamIds).size !== teamIds.length) return false;
  const rows = await db
    .select({ id: team.id })
    .from(team)
    .where(and(eq(team.workspaceId, workspaceId), inArray(team.id, teamIds)));
  return rows.length === teamIds.length;
}

/** Whether the project includes the team, so the team's issues may belong to it. */
async function isProjectTeam(projectId: string, teamId: string) {
  const [row] = await db
    .select({ projectId: projectTeam.projectId })
    .from(projectTeam)
    .where(and(eq(projectTeam.projectId, projectId), eq(projectTeam.teamId, teamId)))
    .limit(1);
  return Boolean(row);
}

/** Projects of the workspace (all, or the one `projectId`) with their lead and teams. */
async function listProjects(workspaceId: string, projectId?: string) {
  const projects = await db
    .select({
      id: project.id,
      title: project.title,
      leadId: project.leadId,
      leadName: userTable.name,
    })
    .from(project)
    .leftJoin(userTable, eq(project.leadId, userTable.id))
    .where(
      and(eq(project.workspaceId, workspaceId), projectId ? eq(project.id, projectId) : undefined),
    )
    .orderBy(asc(project.createdAt), asc(project.id));
  const links = projects.length
    ? await db
        .select({ projectId: projectTeam.projectId, id: team.id, title: team.title })
        .from(projectTeam)
        .innerJoin(team, eq(projectTeam.teamId, team.id))
        .where(
          inArray(
            projectTeam.projectId,
            projects.map((p) => p.id),
          ),
        )
        .orderBy(asc(team.createdAt))
    : [];
  return projects.map((p) => ({
    ...p,
    teams: links.filter((l) => l.projectId === p.id).map(({ id, title }) => ({ id, title })),
  }));
}

/**
 * Where folders and documents live: `space` is "personal" (the user's own, shown in every workspace),
 * "team-<teamId>" (a team's, for its workspace's members) or a workspace id (its members').
 * Null when the user may not open it.
 */
async function findSpace(space: string, userId: string) {
  if (space === "personal") return { workspaceId: null, userId, teamId: null };
  if (space.startsWith("team-")) {
    const teamId = space.slice("team-".length);
    if (!isUuid(teamId)) return null;
    const [found] = await db
      .select({ id: team.id, workspaceId: team.workspaceId })
      .from(team)
      .innerJoin(workspace, eq(team.workspaceId, workspace.id))
      .innerJoin(workspaceMembership, isMember(userId))
      .where(eq(team.id, teamId))
      .limit(1);
    return found ? { workspaceId: found.workspaceId, userId: null, teamId: found.id } : null;
  }
  const found = await findMemberWorkspace(space, userId);
  return found ? { workspaceId: found.id, userId: null, teamId: null } : null;
}
type Space = NonNullable<Awaited<ReturnType<typeof findSpace>>>;

function inSpace(table: typeof folder | typeof document, space: Space) {
  if (space.teamId) return eq(table.teamId, space.teamId);
  // A workspace's own documents, not its teams'.
  if (space.workspaceId) return and(eq(table.workspaceId, space.workspaceId), isNull(table.teamId));
  return eq(table.userId, space.userId!);
}

/** Folders from the top down to `folderId` (for breadcrumbs); null when it is not a folder of the space. */
async function folderPath(space: Space, folderId: string | null) {
  const path: { id: string; title: string }[] = [];
  // No route moves a folder, so parents never form a cycle.
  for (let id = folderId; id;) {
    if (!isUuid(id)) return null;
    const [row] = await db
      .select({ id: folder.id, title: folder.title, parentId: folder.parentId })
      .from(folder)
      .where(and(eq(folder.id, id), inSpace(folder, space)))
      .limit(1);
    if (!row) return null;
    path.unshift({ id: row.id, title: row.title });
    id = row.parentId;
  }
  return path;
}

async function findDocument(space: Space, documentId: string) {
  if (!isUuid(documentId)) return null;
  const [row] = await db
    .select({
      id: document.id,
      title: document.title,
      content: document.content,
      folderId: document.folderId,
    })
    .from(document)
    .where(and(eq(document.id, documentId), inSpace(document, space)))
    .limit(1);
  if (!row) return null;
  return { ...row, path: (await folderPath(space, row.folderId))! };
}

async function findMemberTeam(workspaceId: string, teamId: string, userId: string) {
  if (!isUuid(workspaceId) || !isUuid(teamId)) return null;
  const [row] = await db
    .select({
      id: team.id,
      title: team.title,
      description: team.description,
      workspaceId: team.workspaceId,
    })
    .from(team)
    .innerJoin(workspace, eq(team.workspaceId, workspace.id))
    .innerJoin(workspaceMembership, isMember(userId))
    .where(and(eq(team.id, teamId), eq(team.workspaceId, workspaceId)))
    .limit(1);
  return row ?? null;
}

async function findMemberIssue(
  workspaceId: string,
  teamId: string,
  issueId: string,
  userId: string,
) {
  const found = await findMemberTeam(workspaceId, teamId, userId);
  if (!found || !isUuid(issueId)) return null;
  const [row] = await db
    .select({ id: issue.id, title: issue.title })
    .from(issue)
    .where(and(eq(issue.id, issueId), eq(issue.teamId, found.id)))
    .limit(1);
  return row ?? null;
}

/** Notifies the members of the workspace about something in one of its teams. */
async function notifyMembers(
  workspaceId: string,
  teamId: string,
  values: Pick<typeof notification.$inferInsert, "type" | "title" | "url">,
) {
  // shortcut: every member, the author included, so a one-person workspace can see it work; narrow to subscribers later.
  const members = await db
    .select({ userId: workspaceMembership.userId })
    .from(workspaceMembership)
    .where(eq(workspaceMembership.workspaceId, workspaceId));
  await db
    .insert(notification)
    .values(members.map(({ userId }) => ({ userId, workspaceId, teamId, ...values })));
}

/** The user's notifications: of one team, of one workspace (its teams' included), or all of them. */
function notificationScope(userId: string, scope: { workspaceId?: string; teamId?: string }) {
  return and(
    eq(notification.userId, userId),
    scope.teamId ? eq(notification.teamId, scope.teamId) : undefined,
    scope.workspaceId ? eq(notification.workspaceId, scope.workspaceId) : undefined,
  );
}

const notificationScopeQuery = t.Object({
  workspaceId: t.Optional(t.String()),
  teamId: t.Optional(t.String()),
});

/**
 * The workspace or team whose Telegram chat the member works with, and whether they may change it
 * (owners and admins only). Null when the user is not a member or the team is not in the workspace.
 */
async function findTelegramTarget(workspaceId: string, teamId: string | null, userId: string) {
  const found = teamId
    ? await findMemberTeam(workspaceId, teamId, userId)
    : await findMemberWorkspace(workspaceId, userId);
  if (!found) return null;
  const [membership] = await db
    .select({ role: workspaceMembership.role })
    .from(workspaceMembership)
    .where(
      and(eq(workspaceMembership.workspaceId, workspaceId), eq(workspaceMembership.userId, userId)),
    )
    .limit(1);
  const target: ChatTarget = { workspaceId, teamId };
  return { target, canManage: membership?.role === "owner" || membership?.role === "admin" };
}

/**
 * Workspace, team, issue and status endpoints. Every route requires a session
 * or an in-process user from `internalUser` (401 otherwise). Only workspace members may access a workspace and its
 * teams; anyone else gets 404.
 */
export const workspaceRoutes = new Elysia()
  .macro({
    auth: {
      async resolve({ status, request }) {
        const internal = internalUser.get(request);
        if (internal) return { user: internal };
        const session = await auth.api.getSession({ headers: request.headers });
        if (!session) return status(401, "Unauthorized");
        return { user: session.user };
      },
    },
  })
  .get(
    "/workspace",
    ({ user }) =>
      db
        .select({ id: workspace.id, title: workspace.title })
        .from(workspace)
        .innerJoin(workspaceMembership, isMember(user.id))
        .orderBy(asc(workspace.createdAt)),
    { auth: true },
  )
  .post(
    "/workspace",
    async ({ user, body, status }) => {
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      return db.transaction(async (tx) => {
        const [created] = await tx
          .insert(workspace)
          .values({ title, userId: user.id })
          .returning({ id: workspace.id, title: workspace.title });
        await tx
          .insert(workspaceMembership)
          .values({ workspaceId: created!.id, userId: user.id, role: "owner" });
        return created!;
      });
    },
    { auth: true, body: t.Object({ title: t.String({ minLength: 1 }) }) },
  )
  .get(
    "/workspace/:workspaceId",
    async ({ user, params, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      const teams = await db
        .select({ id: team.id, title: team.title })
        .from(team)
        .where(eq(team.workspaceId, found.id))
        .orderBy(asc(team.createdAt));
      return { ...found, teams };
    },
    { auth: true },
  )
  .patch(
    "/workspace/:workspaceId",
    async ({ user, params, body, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      const [updated] = await db
        .update(workspace)
        .set({ title })
        .where(eq(workspace.id, found.id))
        .returning({ id: workspace.id, title: workspace.title });
      if (!updated) return status(404, "Not Found");
      return updated;
    },
    { auth: true, body: t.Object({ title: t.String({ minLength: 1 }) }) },
  )
  .get(
    "/workspace/:workspaceId/membership",
    async ({ user, params, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      return db
        .select({
          userId: userTable.id,
          name: userTable.name,
          email: userTable.email,
          role: workspaceMembership.role,
        })
        .from(workspaceMembership)
        .innerJoin(userTable, eq(workspaceMembership.userId, userTable.id))
        .where(eq(workspaceMembership.workspaceId, found.id))
        .orderBy(asc(workspaceMembership.createdAt));
    },
    { auth: true },
  )
  .post(
    "/workspace/:workspaceId/membership",
    async ({ user, params, body, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      const email = body.email.trim().toLowerCase();
      const [invitee] = await db
        .select({ id: userTable.id, name: userTable.name, email: userTable.email })
        .from(userTable)
        .where(eq(userTable.email, email))
        .limit(1);
      if (!invitee) return status(422, "User not found");
      const [created] = await db
        .insert(workspaceMembership)
        .values({ workspaceId: found.id, userId: invitee.id, role: "admin" })
        .onConflictDoNothing()
        .returning({ role: workspaceMembership.role });
      if (!created) return status(409, "Already a member");
      return { userId: invitee.id, name: invitee.name, email: invitee.email, role: created.role };
    },
    { auth: true, body: t.Object({ email: t.String({ minLength: 1 }) }) },
  )
  .get(
    "/workspace/:workspaceId/issue",
    async ({ user, params, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      return db
        .select({
          id: issue.id,
          title: issue.title,
          statusId: issue.statusId,
          statusTitle: statusTable.title,
          teamId: team.id,
          teamTitle: team.title,
          assigneeId: issue.assigneeId,
          assigneeName: userTable.name,
        })
        .from(issue)
        .innerJoin(team, eq(issue.teamId, team.id))
        .leftJoin(statusTable, eq(issue.statusId, statusTable.id))
        .leftJoin(userTable, eq(issue.assigneeId, userTable.id))
        .where(eq(team.workspaceId, found.id))
        .orderBy(asc(issue.createdAt), asc(issue.id));
    },
    { auth: true },
  )
  .post(
    "/workspace/:workspaceId/team",
    async ({ user, params, body, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      return db.transaction(async (tx) => {
        const [created] = await tx.insert(team).values({ title, workspaceId: found.id }).returning({
          id: team.id,
          title: team.title,
          workspaceId: team.workspaceId,
        });
        await tx
          .insert(statusTable)
          .values(
            DEFAULT_STATUSES.map((title, position) => ({ title, teamId: created!.id, position })),
          );
        return created!;
      });
    },
    { auth: true, body: t.Object({ title: t.String({ minLength: 1 }) }) },
  )
  .get(
    "/workspace/:workspaceId/team/:teamId",
    async ({ user, params, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found) return status(404, "Not Found");
      const issues = await db
        .select({
          id: issue.id,
          title: issue.title,
          statusId: issue.statusId,
          statusTitle: statusTable.title,
          teamId: issue.teamId,
          assigneeId: issue.assigneeId,
          assigneeName: userTable.name,
        })
        .from(issue)
        .leftJoin(statusTable, eq(issue.statusId, statusTable.id))
        .leftJoin(userTable, eq(issue.assigneeId, userTable.id))
        .where(eq(issue.teamId, found.id))
        .orderBy(asc(issue.position), asc(issue.createdAt), asc(issue.id));
      return { ...found, issues };
    },
    { auth: true },
  )
  .patch(
    "/workspace/:workspaceId/team/:teamId",
    async ({ user, params, body, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found) return status(404, "Not Found");
      // Only the fields in the body change (undefined = keep); an empty description clears it.
      const title = body.title?.trim();
      if (title === "") return status(422, "Title is required");
      const description =
        body.description === undefined ? undefined : body.description.trim() || null;
      const [updated] = await db
        .update(team)
        .set({ title, description })
        .where(eq(team.id, found.id))
        .returning({
          id: team.id,
          title: team.title,
          description: team.description,
          workspaceId: team.workspaceId,
        });
      return updated!;
    },
    {
      auth: true,
      body: t.Object({
        title: t.Optional(t.String({ minLength: 1 })),
        description: t.Optional(t.String()),
      }),
    },
  )
  .delete(
    "/workspace/:workspaceId/team/:teamId",
    async ({ user, params, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found) return status(404, "Not Found");
      // Issues, statuses, documents, folders, notifications and chat links go with it (ON DELETE CASCADE).
      // shortcut: files uploaded into its issues and documents stay in storage, like for deleted documents.
      await db.delete(team).where(eq(team.id, found.id));
      return status(204);
    },
    { auth: true },
  )
  .post(
    "/workspace/:workspaceId/team/:teamId/issue",
    async ({ user, params, body, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found) return status(404, "Not Found");
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      const description = body.description?.trim() ? body.description : null;
      // Assigned to the creator unless the body says otherwise (null = unassigned).
      const assigneeId = body.assigneeId === undefined ? user.id : body.assigneeId;
      if (assigneeId !== null && !(await isWorkspaceMember(params.workspaceId, assigneeId))) {
        return status(422, "Assignee is not a workspace member");
      }
      const projectId = body.projectId ?? null;
      if (projectId !== null && !(await isProjectTeam(projectId, found.id))) {
        return status(422, "Project does not include this team");
      }
      const statusId = body.statusId ?? null;
      if (statusId !== null) {
        const [owned] = isUuid(statusId)
          ? await db
              .select({ id: statusTable.id })
              .from(statusTable)
              .where(and(eq(statusTable.id, statusId), eq(statusTable.teamId, found.id)))
              .limit(1)
          : [];
        if (!owned) return status(422, "Unknown status");
      }
      const [created] = await db
        .insert(issue)
        .values({
          title,
          description,
          teamId: found.id,
          creatorId: user.id,
          assigneeId,
          projectId,
          statusId,
          // New issues go last.
          position: sql`(SELECT coalesce(max(${issue.position}), -1) + 1 FROM ${issue})`,
        })
        .returning({
          id: issue.id,
          title: issue.title,
          description: issue.description,
          statusId: issue.statusId,
          assigneeId: issue.assigneeId,
          projectId: issue.projectId,
          teamId: issue.teamId,
        });
      // Not awaited: Telegram being slow or down must not delay or fail the creation.
      void notifyIssueCreated(params.workspaceId, created!).catch((err) =>
        console.error("Telegram notify failed:", err instanceof Error ? err.message : err),
      );
      await notifyMembers(params.workspaceId, found.id, {
        type: "issue_created",
        title: created!.title,
        url: `/${params.workspaceId}/${found.id}/${created!.id}`,
      });
      return created;
    },
    {
      auth: true,
      body: t.Object({
        title: t.String({ minLength: 1 }),
        description: t.Optional(t.String()),
        assigneeId: t.Optional(t.Nullable(t.String())),
        projectId: t.Optional(t.Nullable(t.String())),
        statusId: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .put(
    "/workspace/:workspaceId/team/:teamId/issue/order",
    async ({ user, params, body, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found) return status(404, "Not Found");
      if (new Set(body.ids).size !== body.ids.length) return status(422, "Duplicate ids");
      const statusId = body.statusId;
      if (statusId != null) {
        const [owned] = isUuid(statusId)
          ? await db
              .select({ id: statusTable.id })
              .from(statusTable)
              .where(and(eq(statusTable.id, statusId), eq(statusTable.teamId, found.id)))
              .limit(1)
          : [];
        if (!owned) return status(422, "Unknown status");
      }
      const rows = body.ids.length
        ? await db
            .select({ position: issue.position })
            .from(issue)
            .where(and(eq(issue.teamId, found.id), inArray(issue.id, body.ids)))
        : [];
      if (rows.length !== body.ids.length) return status(422, "Unknown issue");
      // The listed issues swap the positions they already hold, so the team's other issues keep their place.
      const positions = rows.map((r) => r.position).sort((a, b) => a - b);
      await db.transaction(async (tx) => {
        for (const [i, id] of body.ids.entries()) {
          await tx.update(issue).set({ position: positions[i]!, statusId }).where(eq(issue.id, id));
        }
      });
      return status(204);
    },
    {
      auth: true,
      // `ids` in their new order. With `statusId` (a board column; null = no status) they all move to it.
      body: t.Object({ statusId: t.Optional(t.Nullable(t.String())), ids: t.Array(t.String()) }),
    },
  )
  .get(
    "/workspace/:workspaceId/team/:teamId/issue/:issueId",
    async ({ user, params, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found || !isUuid(params.issueId)) return status(404, "Not Found");
      const [row] = await db
        .select({
          id: issue.id,
          title: issue.title,
          description: issue.description,
          statusId: issue.statusId,
          assigneeId: issue.assigneeId,
          projectId: issue.projectId,
          teamId: issue.teamId,
        })
        .from(issue)
        .where(and(eq(issue.id, params.issueId), eq(issue.teamId, found.id)))
        .limit(1);
      if (!row) return status(404, "Not Found");
      return row;
    },
    { auth: true },
  )
  .get(
    "/workspace/:workspaceId/team/:teamId/issue/:issueId/comment",
    async ({ user, params, status }) => {
      const found = await findMemberIssue(
        params.workspaceId,
        params.teamId,
        params.issueId,
        user.id,
      );
      if (!found) return status(404, "Not Found");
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
    },
    { auth: true },
  )
  .post(
    "/workspace/:workspaceId/team/:teamId/issue/:issueId/comment",
    async ({ user, params, body, status }) => {
      const found = await findMemberIssue(
        params.workspaceId,
        params.teamId,
        params.issueId,
        user.id,
      );
      if (!found) return status(404, "Not Found");
      const text = body.body.trim();
      if (!text) return status(422, "Comment is required");
      const [created] = await db
        .insert(comment)
        .values({ body: text, issueId: found.id, userId: user.id })
        .returning({ id: comment.id, body: comment.body, createdAt: comment.createdAt });
      await notifyMembers(params.workspaceId, params.teamId, {
        type: "comment_created",
        title: found.title,
        url: `/${params.workspaceId}/${params.teamId}/${found.id}#comment-${created!.id}`,
      });
      // MCP's in-process user carries only an id, so read the name.
      const [author] = await db
        .select({ name: userTable.name })
        .from(userTable)
        .where(eq(userTable.id, user.id))
        .limit(1);
      return { ...created!, userId: user.id, userName: author?.name ?? "" };
    },
    { auth: true, body: t.Object({ body: t.String({ minLength: 1 }) }) },
  )
  .patch(
    "/workspace/:workspaceId/team/:teamId/issue/:issueId",
    async ({ user, params, body, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found || !isUuid(params.issueId)) return status(404, "Not Found");
      // Only the fields in the body change (undefined = keep); null clears.
      const title = body.title?.trim();
      if (title === "") return status(422, "Title is required");
      const description =
        body.description === undefined
          ? undefined
          : body.description.trim()
            ? body.description
            : null;
      const { statusId, assigneeId, projectId } = body;
      if (assigneeId != null && !(await isWorkspaceMember(params.workspaceId, assigneeId))) {
        return status(422, "Assignee is not a workspace member");
      }
      if (projectId != null && !(await isProjectTeam(projectId, found.id))) {
        return status(422, "Project does not include this team");
      }
      if (statusId != null) {
        if (!isUuid(statusId)) return status(422, "Unknown status");
        const [owned] = await db
          .select({ id: statusTable.id })
          .from(statusTable)
          .where(and(eq(statusTable.id, statusId), eq(statusTable.teamId, found.id)))
          .limit(1);
        if (!owned) return status(422, "Unknown status");
      }
      const [before] = await db
        .select({ description: issue.description })
        .from(issue)
        .where(and(eq(issue.id, params.issueId), eq(issue.teamId, found.id)))
        .limit(1);
      if (!before) return status(404, "Not Found");
      const [updated] = await db
        .update(issue)
        // updatedAt keeps the set non-empty when the body changes nothing.
        .set({ title, description, statusId, assigneeId, projectId, updatedAt: new Date() })
        .where(and(eq(issue.id, params.issueId), eq(issue.teamId, found.id)))
        .returning({
          id: issue.id,
          title: issue.title,
          description: issue.description,
          statusId: issue.statusId,
          assigneeId: issue.assigneeId,
          projectId: issue.projectId,
          teamId: issue.teamId,
        });
      if (!updated) return status(404, "Not Found");
      if (description === undefined) return updated;
      // shortcut: a file also linked from another issue or a comment is deleted too; track references in the DB if that matters.
      const kept = linkedFileIds(params.workspaceId, description);
      const removed = [...linkedFileIds(params.workspaceId, before.description)].filter(
        (id) => !kept.has(id),
      );
      await Promise.all(removed.map((id) => s3.delete(`${params.workspaceId}/${id}`)));
      return updated;
    },
    {
      auth: true,
      body: t.Object({
        title: t.Optional(t.String({ minLength: 1 })),
        description: t.Optional(t.String()),
        statusId: t.Optional(t.Nullable(t.String())),
        assigneeId: t.Optional(t.Nullable(t.String())),
        projectId: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .post(
    "/workspace/:workspaceId/file",
    async ({ user, params, body, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      // Stored in RustFS (Bun's `s3` reads the `S3_*` env) as `<workspaceId>/<fileId>`.
      const fileId = Bun.randomUUIDv7();
      const { file } = body;
      await s3.write(`${found.id}/${fileId}`, file, {
        type: file.type || "application/octet-stream",
        // Images render inline; anything else downloads under its original name.
        contentDisposition: file.type.startsWith("image/")
          ? "inline"
          : `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`,
      });
      return { url: `/api/workspace/${found.id}/file/${fileId}` };
    },
    { auth: true, body: t.Object({ file: t.File({ maxSize: "10m" }) }) },
  )
  .get(
    "/workspace/:workspaceId/file/:fileId",
    async ({ user, params, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found || !isUuid(params.fileId)) return status(404, "Not Found");
      const res = await fetch(s3.presign(`${found.id}/${params.fileId}`));
      if (!res.ok) return status(404, "Not Found");
      return new Response(res.body, {
        headers: {
          "content-type": res.headers.get("content-type") ?? "application/octet-stream",
          "content-disposition": res.headers.get("content-disposition") ?? "attachment",
          // File ids are never reused, so the bytes never change.
          "cache-control": "private, max-age=31536000, immutable",
          // Uploads are user content on the app origin: never let one (e.g. an SVG) run script.
          "content-security-policy": "sandbox; default-src 'none'; style-src 'unsafe-inline'",
          "x-content-type-options": "nosniff",
        },
      });
    },
    { auth: true },
  )
  .delete(
    "/workspace/:workspaceId/file/:fileId",
    async ({ user, params, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found || !isUuid(params.fileId)) return status(404, "Not Found");
      await s3.delete(`${found.id}/${params.fileId}`);
      return status(204);
    },
    { auth: true },
  )
  .get(
    "/workspace/:workspaceId/team/:teamId/status",
    async ({ user, params, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found) return status(404, "Not Found");
      return db
        .select({ id: statusTable.id, title: statusTable.title })
        .from(statusTable)
        .where(eq(statusTable.teamId, found.id))
        .orderBy(asc(statusTable.position), asc(statusTable.createdAt), asc(statusTable.id));
    },
    { auth: true },
  )
  .post(
    "/workspace/:workspaceId/team/:teamId/status",
    async ({ user, params, body, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found) return status(404, "Not Found");
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      const [created] = await db
        .insert(statusTable)
        .values({
          title,
          teamId: found.id,
          // New statuses go last.
          position: sql`(SELECT coalesce(max(${statusTable.position}), -1) + 1 FROM ${statusTable} WHERE ${statusTable.teamId} = ${found.id})`,
        })
        .returning({ id: statusTable.id, title: statusTable.title });
      return created;
    },
    { auth: true, body: t.Object({ title: t.String({ minLength: 1 }) }) },
  )
  .put(
    "/workspace/:workspaceId/team/:teamId/status/order",
    async ({ user, params, body, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found) return status(404, "Not Found");
      const current = await db
        .select({ id: statusTable.id })
        .from(statusTable)
        .where(eq(statusTable.teamId, found.id));
      const ids = new Set(body.ids);
      if (
        ids.size !== body.ids.length ||
        ids.size !== current.length ||
        current.some((s) => !ids.has(s.id))
      ) {
        return status(422, "ids must list every status of the team once");
      }
      await db.transaction(async (tx) => {
        for (const [position, id] of body.ids.entries()) {
          await tx.update(statusTable).set({ position }).where(eq(statusTable.id, id));
        }
      });
      return status(204);
    },
    { auth: true, body: t.Object({ ids: t.Array(t.String()) }) },
  )
  .patch(
    "/workspace/:workspaceId/team/:teamId/status/:statusId",
    async ({ user, params, body, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found || !isUuid(params.statusId)) return status(404, "Not Found");
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      const [updated] = await db
        .update(statusTable)
        .set({ title })
        .where(and(eq(statusTable.id, params.statusId), eq(statusTable.teamId, found.id)))
        .returning({ id: statusTable.id, title: statusTable.title });
      if (!updated) return status(404, "Not Found");
      return updated;
    },
    { auth: true, body: t.Object({ title: t.String({ minLength: 1 }) }) },
  )
  .delete(
    "/workspace/:workspaceId/team/:teamId/status/:statusId",
    async ({ user, params, status }) => {
      const found = await findMemberTeam(params.workspaceId, params.teamId, user.id);
      if (!found || !isUuid(params.statusId)) return status(404, "Not Found");
      const [deleted] = await db
        .delete(statusTable)
        .where(and(eq(statusTable.id, params.statusId), eq(statusTable.teamId, found.id)))
        .returning({ id: statusTable.id });
      if (!deleted) return status(404, "Not Found");
      return deleted;
    },
    { auth: true },
  )
  .get(
    "/workspace/:workspaceId/project",
    async ({ user, params, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      return listProjects(found.id);
    },
    { auth: true },
  )
  .post(
    "/workspace/:workspaceId/project",
    async ({ user, params, body, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      if (!(await areWorkspaceTeams(found.id, body.teamIds))) return status(422, "Unknown team");
      // Led by the creator unless the body says otherwise (null = no lead).
      const leadId = body.leadId === undefined ? user.id : body.leadId;
      if (leadId !== null && !(await isWorkspaceMember(found.id, leadId))) {
        return status(422, "Lead is not a workspace member");
      }
      const id = await db.transaction(async (tx) => {
        const [created] = await tx
          .insert(project)
          .values({ title, leadId, workspaceId: found.id })
          .returning({ id: project.id });
        await tx
          .insert(projectTeam)
          .values(body.teamIds.map((teamId) => ({ projectId: created!.id, teamId })));
        return created!.id;
      });
      return (await listProjects(found.id, id))[0];
    },
    {
      auth: true,
      body: t.Object({
        title: t.String({ minLength: 1 }),
        teamIds: t.Array(t.String(), { minItems: 1 }),
        leadId: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .get(
    "/workspace/:workspaceId/project/:projectId",
    async ({ user, params, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      const [row] = await listProjects(found.id, params.projectId);
      if (!row) return status(404, "Not Found");
      const issues = await db
        .select({
          id: issue.id,
          title: issue.title,
          statusId: issue.statusId,
          statusTitle: statusTable.title,
          teamId: team.id,
          teamTitle: team.title,
          assigneeId: issue.assigneeId,
          assigneeName: userTable.name,
        })
        .from(issue)
        .innerJoin(team, eq(issue.teamId, team.id))
        .leftJoin(statusTable, eq(issue.statusId, statusTable.id))
        .leftJoin(userTable, eq(issue.assigneeId, userTable.id))
        .where(eq(issue.projectId, row.id))
        .orderBy(asc(issue.createdAt), asc(issue.id));
      return { ...row, issues };
    },
    { auth: true },
  )
  .patch(
    "/workspace/:workspaceId/project/:projectId",
    async ({ user, params, body, status }) => {
      const found = await findMemberWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      const [row] = await listProjects(found.id, params.projectId);
      if (!row) return status(404, "Not Found");
      // Only the fields in the body change (undefined = keep); a null leadId clears the lead.
      const title = body.title?.trim();
      if (title === "") return status(422, "Title is required");
      const { teamIds, leadId } = body;
      if (teamIds && !(await areWorkspaceTeams(found.id, teamIds)))
        return status(422, "Unknown team");
      if (leadId != null && !(await isWorkspaceMember(found.id, leadId))) {
        return status(422, "Lead is not a workspace member");
      }
      await db.transaction(async (tx) => {
        await tx
          .update(project)
          .set({ title, leadId, updatedAt: new Date() })
          .where(eq(project.id, row.id));
        if (!teamIds) return;
        await tx.delete(projectTeam).where(eq(projectTeam.projectId, row.id));
        await tx
          .insert(projectTeam)
          .values(teamIds.map((teamId) => ({ projectId: row.id, teamId })));
        // Issues of teams no longer in the project leave it.
        await tx
          .update(issue)
          .set({ projectId: null })
          .where(and(eq(issue.projectId, row.id), notInArray(issue.teamId, teamIds)));
      });
      return (await listProjects(found.id, row.id))[0];
    },
    {
      auth: true,
      body: t.Object({
        title: t.Optional(t.String({ minLength: 1 })),
        teamIds: t.Optional(t.Array(t.String(), { minItems: 1 })),
        leadId: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .get(
    "/drive/:space/folder/:folderId?",
    async ({ user, params, status }) => {
      const space = await findSpace(params.space, user.id);
      if (!space) return status(404, "Not Found");
      const folderId = params.folderId ?? null;
      const path = await folderPath(space, folderId);
      if (!path) return status(404, "Not Found");
      const folders = await db
        .select({ id: folder.id, title: folder.title })
        .from(folder)
        .where(
          and(
            inSpace(folder, space),
            folderId ? eq(folder.parentId, folderId) : isNull(folder.parentId),
          ),
        )
        .orderBy(asc(folder.title), asc(folder.id));
      const documents = await db
        .select({ id: document.id, title: document.title, updatedAt: document.updatedAt })
        .from(document)
        .where(
          and(
            inSpace(document, space),
            folderId ? eq(document.folderId, folderId) : isNull(document.folderId),
          ),
        )
        .orderBy(asc(document.title), asc(document.id));
      return { path, folders, documents };
    },
    { auth: true },
  )
  .post(
    "/drive/:space/folder",
    async ({ user, params, body, status }) => {
      const space = await findSpace(params.space, user.id);
      if (!space) return status(404, "Not Found");
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      const parentId = body.parentId ?? null;
      if (!(await folderPath(space, parentId))) return status(422, "Unknown folder");
      const [created] = await db
        .insert(folder)
        .values({ title, parentId, ...space })
        .returning({ id: folder.id, title: folder.title });
      return created!;
    },
    {
      auth: true,
      body: t.Object({
        title: t.String({ minLength: 1 }),
        parentId: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .patch(
    "/drive/:space/folder/:folderId",
    async ({ user, params, body, status }) => {
      const space = await findSpace(params.space, user.id);
      const path = space && (await folderPath(space, params.folderId));
      if (!path) return status(404, "Not Found");
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      const [updated] = await db
        .update(folder)
        .set({ title })
        .where(eq(folder.id, params.folderId))
        .returning({ id: folder.id, title: folder.title });
      return updated!;
    },
    { auth: true, body: t.Object({ title: t.String({ minLength: 1 }) }) },
  )
  .delete(
    "/drive/:space/folder/:folderId",
    async ({ user, params, status }) => {
      const space = await findSpace(params.space, user.id);
      const path = space && (await folderPath(space, params.folderId));
      if (!path) return status(404, "Not Found");
      // Subfolders and documents go with it (ON DELETE CASCADE).
      // shortcut: files uploaded into deleted documents stay in storage; delete their links' files if storage grows.
      await db.delete(folder).where(eq(folder.id, params.folderId));
      return status(204);
    },
    { auth: true },
  )
  .post(
    "/drive/:space/document",
    async ({ user, params, body, status }) => {
      const space = await findSpace(params.space, user.id);
      if (!space) return status(404, "Not Found");
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      const folderId = body.folderId ?? null;
      if (!(await folderPath(space, folderId))) return status(422, "Unknown folder");
      const [created] = await db
        .insert(document)
        .values({ title, folderId, ...space })
        .returning({ id: document.id });
      return (await findDocument(space, created!.id))!;
    },
    {
      auth: true,
      body: t.Object({
        title: t.String({ minLength: 1 }),
        folderId: t.Optional(t.Nullable(t.String())),
      }),
    },
  )
  .get(
    "/drive/:space/document/:documentId",
    async ({ user, params, status }) => {
      const space = await findSpace(params.space, user.id);
      const found = space && (await findDocument(space, params.documentId));
      if (!found) return status(404, "Not Found");
      return found;
    },
    { auth: true },
  )
  .patch(
    "/drive/:space/document/:documentId",
    async ({ user, params, body, status }) => {
      const space = await findSpace(params.space, user.id);
      const found = space && (await findDocument(space, params.documentId));
      if (!space || !found) return status(404, "Not Found");
      // Only the fields in the body change (undefined = keep).
      const title = body.title?.trim();
      if (title === "") return status(422, "Title is required");
      const content =
        body.content === undefined ? undefined : body.content.trim() ? body.content : null;
      await db
        .update(document)
        .set({ title, content, updatedAt: new Date() })
        .where(eq(document.id, found.id));
      return (await findDocument(space, found.id))!;
    },
    {
      auth: true,
      body: t.Object({
        title: t.Optional(t.String({ minLength: 1 })),
        content: t.Optional(t.String()),
      }),
    },
  )
  .delete(
    "/drive/:space/document/:documentId",
    async ({ user, params, status }) => {
      const space = await findSpace(params.space, user.id);
      const found = space && (await findDocument(space, params.documentId));
      if (!found) return status(404, "Not Found");
      await db.delete(document).where(eq(document.id, found.id));
      return status(204);
    },
    { auth: true },
  )
  .get(
    "/notification",
    ({ user, query }) =>
      db
        .select({
          id: notification.id,
          type: notification.type,
          title: notification.title,
          url: notification.url,
          readAt: notification.readAt,
          createdAt: notification.createdAt,
          workspaceId: notification.workspaceId,
          workspaceTitle: workspace.title,
          teamId: notification.teamId,
          teamTitle: team.title,
        })
        .from(notification)
        .leftJoin(workspace, eq(notification.workspaceId, workspace.id))
        .leftJoin(team, eq(notification.teamId, team.id))
        .where(notificationScope(user.id, query))
        .orderBy(desc(notification.createdAt), desc(notification.id))
        // shortcut: newest 100 only; add paging when someone needs older ones.
        .limit(100),
    { auth: true, query: notificationScopeQuery },
  )
  .get(
    "/notification/unread",
    // Unread counts per workspace and team; the app sums them for each list.
    ({ user }) =>
      db
        .select({
          workspaceId: notification.workspaceId,
          teamId: notification.teamId,
          count: count(),
        })
        .from(notification)
        .where(and(eq(notification.userId, user.id), isNull(notification.readAt)))
        .groupBy(notification.workspaceId, notification.teamId),
    { auth: true },
  )
  .post(
    "/notification/read",
    async ({ user, body, status }) => {
      await db
        .update(notification)
        .set({ readAt: new Date() })
        .where(and(notificationScope(user.id, body), isNull(notification.readAt)));
      return status(204);
    },
    // Marks the same notifications GET /notification lists for this scope as read.
    { auth: true, body: notificationScopeQuery },
  )
  .get(
    "/workspace/:workspaceId/telegram",
    async ({ user, params, status }) => {
      const found = await findTelegramTarget(params.workspaceId, null, user.id);
      if (!found) return status(404, "Not Found");
      return { chat: await getLinkedChat(found.target), canManage: found.canManage };
    },
    { auth: true },
  )
  .post(
    "/workspace/:workspaceId/telegram/link",
    async ({ user, params, status }) => {
      const found = await findTelegramTarget(params.workspaceId, null, user.id);
      if (!found) return status(404, "Not Found");
      if (!found.canManage) return status(403, "Forbidden");
      return { url: await createLinkUrl(found.target) };
    },
    { auth: true },
  )
  .delete(
    "/workspace/:workspaceId/telegram",
    async ({ user, params, status }) => {
      const found = await findTelegramTarget(params.workspaceId, null, user.id);
      if (!found) return status(404, "Not Found");
      if (!found.canManage) return status(403, "Forbidden");
      await unlinkTarget(found.target);
      return status(204);
    },
    { auth: true },
  )
  .get(
    "/workspace/:workspaceId/team/:teamId/telegram",
    async ({ user, params, status }) => {
      const found = await findTelegramTarget(params.workspaceId, params.teamId, user.id);
      if (!found) return status(404, "Not Found");
      return { chat: await getLinkedChat(found.target), canManage: found.canManage };
    },
    { auth: true },
  )
  .post(
    "/workspace/:workspaceId/team/:teamId/telegram/link",
    async ({ user, params, status }) => {
      const found = await findTelegramTarget(params.workspaceId, params.teamId, user.id);
      if (!found) return status(404, "Not Found");
      if (!found.canManage) return status(403, "Forbidden");
      return { url: await createLinkUrl(found.target) };
    },
    { auth: true },
  )
  .delete(
    "/workspace/:workspaceId/team/:teamId/telegram",
    async ({ user, params, status }) => {
      const found = await findTelegramTarget(params.workspaceId, params.teamId, user.id);
      if (!found) return status(404, "Not Found");
      if (!found.canManage) return status(403, "Forbidden");
      await unlinkTarget(found.target);
      return status(204);
    },
    { auth: true },
  );
