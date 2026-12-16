import { and, asc, eq, ilike, isNull, or } from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import {
  issue,
  status as statusTable,
  team,
  user as userTable,
  workspace,
  workspaceMembership,
} from "@/db/tables";
import { isUuid } from "@/lib/is-uuid";
import { one } from "@/lib/one";
import { requireTitle } from "@/lib/require-title";
import type { WorkspaceModel } from "@/modules/workspace/model";

export abstract class WorkspaceService {
  /** Joins `workspaceMembership` for `userId`, so only members' workspaces match. */
  static memberOf(userId: string) {
    return and(
      eq(workspaceMembership.workspaceId, workspace.id),
      eq(workspaceMembership.userId, userId)
    );
  }

  /** The workspace when `userId` is a member; 404 otherwise. */
  static async find(workspaceId: string, userId: string) {
    const [row] = isUuid(workspaceId)
      ? await db
          .select({
            id: workspace.id,
            title: workspace.title,
            description: workspace.description,
          })
          .from(workspace)
          .innerJoin(workspaceMembership, WorkspaceService.memberOf(userId))
          .where(eq(workspace.id, workspaceId))
          .limit(1)
      : [];
    if (!row) {
      throw status(404, "Not Found");
    }
    return row;
  }

  /** The user's role in the workspace, or null when they are not a member. */
  static async role(workspaceId: string, userId: string) {
    const [row] = await db
      .select({ role: workspaceMembership.role })
      .from(workspaceMembership)
      .where(
        and(
          eq(workspaceMembership.workspaceId, workspaceId),
          eq(workspaceMembership.userId, userId)
        )
      )
      .limit(1);
    return row?.role ?? null;
  }

  /** Whether `userId` belongs to the workspace; an issue's assignee and a project's lead must. */
  static async isMember(workspaceId: string, userId: string) {
    return (await WorkspaceService.role(workspaceId, userId)) !== null;
  }

  static list(userId: string) {
    return db
      .select({ id: workspace.id, title: workspace.title })
      .from(workspace)
      .innerJoin(workspaceMembership, WorkspaceService.memberOf(userId))
      .orderBy(asc(workspace.createdAt));
  }

  static create(userId: string, rawTitle: string) {
    const title = requireTitle(rawTitle);
    return db.transaction(async (tx) => {
      const created = one(
        await tx
          .insert(workspace)
          .values({ title, userId })
          .returning({ id: workspace.id, title: workspace.title })
      );
      await tx
        .insert(workspaceMembership)
        .values({ workspaceId: created.id, userId, role: "owner" });
      return created;
    });
  }

  static async get(workspaceId: string, userId: string) {
    const found = await WorkspaceService.find(workspaceId, userId);
    const teams = await db
      .select({ id: team.id, title: team.title })
      .from(team)
      .where(eq(team.workspaceId, found.id))
      .orderBy(asc(team.createdAt));
    return { ...found, teams };
  }

  /** Only the fields in the body change (undefined = keep); an empty description clears it. */
  static async update(
    workspaceId: string,
    userId: string,
    body: WorkspaceModel["updateBody"]
  ) {
    const found = await WorkspaceService.find(workspaceId, userId);
    const title =
      body.title === undefined ? undefined : requireTitle(body.title);
    const description =
      body.description === undefined
        ? undefined
        : body.description.trim() || null;
    return one(
      await db
        .update(workspace)
        .set({ title, description })
        .where(eq(workspace.id, found.id))
        .returning({
          id: workspace.id,
          title: workspace.title,
          description: workspace.description,
        })
    );
  }

  static async listMembers(workspaceId: string, userId: string) {
    const found = await WorkspaceService.find(workspaceId, userId);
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
  }

  /** Up to 10 users who are not members yet, by email or name prefix, for the invite form. */
  static async searchUsers(workspaceId: string, userId: string, query: string) {
    const found = await WorkspaceService.find(workspaceId, userId);
    const q = query.trim().toLowerCase();
    // shortcut: 2+ characters before anything is listed, so one letter cannot page through every user.
    if (q.length < 2) {
      return [];
    }
    const pattern = `${q.replace(/[\\%_]/gu, "\\$&")}%`;
    return db
      .select({
        userId: userTable.id,
        name: userTable.name,
        email: userTable.email,
      })
      .from(userTable)
      .leftJoin(
        workspaceMembership,
        and(
          eq(workspaceMembership.userId, userTable.id),
          eq(workspaceMembership.workspaceId, found.id)
        )
      )
      .where(
        and(
          isNull(workspaceMembership.id),
          or(ilike(userTable.email, pattern), ilike(userTable.name, pattern))
        )
      )
      .orderBy(asc(userTable.email))
      .limit(10);
  }

  /** Owners and admins remove anyone but an owner; any member may remove themselves (leave). */
  static async removeMember(
    workspaceId: string,
    userId: string,
    memberId: string
  ) {
    const found = await WorkspaceService.find(workspaceId, userId);
    const actorRole = await WorkspaceService.role(found.id, userId);
    if (memberId !== userId && actorRole === "member") {
      throw status(403, "Forbidden");
    }
    const targetRole = await WorkspaceService.role(found.id, memberId);
    if (!targetRole) {
      throw status(404, "Not Found");
    }
    if (targetRole === "owner") {
      throw status(409, "The owner cannot be removed");
    }
    await db
      .delete(workspaceMembership)
      .where(
        and(
          eq(workspaceMembership.workspaceId, found.id),
          eq(workspaceMembership.userId, memberId)
        )
      );
  }

  /** Only the owner deletes a workspace; its teams, issues, documents and memberships go with it (ON DELETE CASCADE). */
  static async remove(workspaceId: string, userId: string) {
    const found = await WorkspaceService.find(workspaceId, userId);
    if ((await WorkspaceService.role(found.id, userId)) !== "owner") {
      throw status(403, "Forbidden");
    }
    // shortcut: uploaded files stay in storage, as when a team is deleted.
    await db.delete(workspace).where(eq(workspace.id, found.id));
  }

  /** Issues of all the workspace's teams. */
  static async listIssues(workspaceId: string, userId: string) {
    const found = await WorkspaceService.find(workspaceId, userId);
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
  }
}
