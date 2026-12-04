import { Elysia, t } from "elysia";
import { and, asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { issue, team, workspace } from "@/db/tables";
import { auth } from "@/lib/auth";

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function isUuid(value: string) {
  return UUID_RE.test(value);
}

async function findOwnedWorkspace(workspaceId: string, userId: string) {
  if (!isUuid(workspaceId)) return null;
  const [row] = await db
    .select({ id: workspace.id, title: workspace.title })
    .from(workspace)
    .where(and(eq(workspace.id, workspaceId), eq(workspace.userId, userId)))
    .limit(1);
  return row ?? null;
}

async function findOwnedTeam(
  workspaceId: string,
  teamId: string,
  userId: string,
) {
  if (!isUuid(workspaceId) || !isUuid(teamId)) return null;
  const [row] = await db
    .select({
      id: team.id,
      title: team.title,
      workspaceId: team.workspaceId,
    })
    .from(team)
    .innerJoin(workspace, eq(team.workspaceId, workspace.id))
    .where(
      and(
        eq(team.id, teamId),
        eq(team.workspaceId, workspaceId),
        eq(workspace.userId, userId),
      ),
    )
    .limit(1);
  return row ?? null;
}

/**
 * Workspace, team and issue endpoints under `/api`. Every route requires a session
 * (401 otherwise). Only the workspace owner may access a workspace and its
 * teams; anyone else gets 404.
 */
export const workspaceRoutes = new Elysia({ prefix: "/api" })
  .macro({
    auth: {
      async resolve({ status, request: { headers } }) {
        const session = await auth.api.getSession({ headers });
        if (!session) return status(401, "Unauthorized");
        return { user: session.user };
      },
    },
  })
  .get(
    "/workspaces",
    ({ user }) =>
      db
        .select({ id: workspace.id, title: workspace.title })
        .from(workspace)
        .where(eq(workspace.userId, user.id))
        .orderBy(asc(workspace.createdAt)),
    { auth: true },
  )
  .get(
    "/workspaces/:workspaceId",
    async ({ user, params, status }) => {
      const found = await findOwnedWorkspace(params.workspaceId, user.id);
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
  .post(
    "/workspaces/:workspaceId/teams",
    async ({ user, params, body, status }) => {
      const found = await findOwnedWorkspace(params.workspaceId, user.id);
      if (!found) return status(404, "Not Found");
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      const [created] = await db
        .insert(team)
        .values({ title, workspaceId: found.id })
        .returning({
          id: team.id,
          title: team.title,
          workspaceId: team.workspaceId,
        });
      return created;
    },
    { auth: true, body: t.Object({ title: t.String({ minLength: 1 }) }) },
  )
  .get(
    "/workspaces/:workspaceId/teams/:teamId",
    async ({ user, params, status }) => {
      const found = await findOwnedTeam(
        params.workspaceId,
        params.teamId,
        user.id,
      );
      if (!found) return status(404, "Not Found");
      const issues = await db
        .select({ id: issue.id, title: issue.title, status: issue.status })
        .from(issue)
        .where(eq(issue.teamId, found.id))
        .orderBy(asc(issue.createdAt));
      return { ...found, issues };
    },
    { auth: true },
  )
  .post(
    "/workspaces/:workspaceId/teams/:teamId/issues",
    async ({ user, params, body, status }) => {
      const found = await findOwnedTeam(
        params.workspaceId,
        params.teamId,
        user.id,
      );
      if (!found) return status(404, "Not Found");
      const title = body.title.trim();
      if (!title) return status(422, "Title is required");
      const description = body.description?.trim() ? body.description : null;
      const [created] = await db
        .insert(issue)
        .values({ title, description, teamId: found.id, creatorId: user.id })
        .returning({
          id: issue.id,
          title: issue.title,
          description: issue.description,
          status: issue.status,
          teamId: issue.teamId,
        });
      return created;
    },
    {
      auth: true,
      body: t.Object({
        title: t.String({ minLength: 1 }),
        description: t.Optional(t.String()),
      }),
    },
  )
  .get(
    "/workspaces/:workspaceId/teams/:teamId/issues/:issueId",
    async ({ user, params, status }) => {
      const found = await findOwnedTeam(
        params.workspaceId,
        params.teamId,
        user.id,
      );
      if (!found || !isUuid(params.issueId)) return status(404, "Not Found");
      const [row] = await db
        .select({
          id: issue.id,
          title: issue.title,
          description: issue.description,
          status: issue.status,
          teamId: issue.teamId,
        })
        .from(issue)
        .where(and(eq(issue.id, params.issueId), eq(issue.teamId, found.id)))
        .limit(1);
      if (!row) return status(404, "Not Found");
      return row;
    },
    { auth: true },
  );
