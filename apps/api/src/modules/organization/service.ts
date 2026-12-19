import { and, asc, eq, ilike, isNull, or } from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import {
  organization,
  organizationMembership,
  status as statusTable,
  task,
  team,
  user as userTable,
} from "@/db/tables";
import { isUuid } from "@/lib/is-uuid";
import { one } from "@/lib/one";
import { requireTitle } from "@/lib/require-title";
import type { OrganizationModel } from "@/modules/organization/model";

export abstract class OrganizationService {
  /** Joins `organizationMembership` for `userId`, so only members' organizations match. */
  static memberOf(userId: string) {
    return and(
      eq(organizationMembership.organizationId, organization.id),
      eq(organizationMembership.userId, userId)
    );
  }

  /** The organization when `userId` is a member; 404 otherwise. */
  static async find(organizationId: string, userId: string) {
    const [row] = isUuid(organizationId)
      ? await db
          .select({
            id: organization.id,
            title: organization.title,
            description: organization.description,
          })
          .from(organization)
          .innerJoin(
            organizationMembership,
            OrganizationService.memberOf(userId)
          )
          .where(eq(organization.id, organizationId))
          .limit(1)
      : [];
    if (!row) {
      throw status(404, "Not Found");
    }
    return row;
  }

  /** The user's role in the organization, or null when they are not a member. */
  static async role(organizationId: string, userId: string) {
    const [row] = await db
      .select({ role: organizationMembership.role })
      .from(organizationMembership)
      .where(
        and(
          eq(organizationMembership.organizationId, organizationId),
          eq(organizationMembership.userId, userId)
        )
      )
      .limit(1);
    return row?.role ?? null;
  }

  /** Whether `userId` belongs to the organization; a task's assignee and a project's lead must. */
  static async isMember(organizationId: string, userId: string) {
    return (await OrganizationService.role(organizationId, userId)) !== null;
  }

  static list(userId: string) {
    return db
      .select({ id: organization.id, title: organization.title })
      .from(organization)
      .innerJoin(organizationMembership, OrganizationService.memberOf(userId))
      .orderBy(asc(organization.createdAt));
  }

  static create(userId: string, rawTitle: string) {
    const title = requireTitle(rawTitle);
    return db.transaction(async (tx) => {
      const created = one(
        await tx
          .insert(organization)
          .values({ title, userId })
          .returning({ id: organization.id, title: organization.title })
      );
      await tx
        .insert(organizationMembership)
        .values({ organizationId: created.id, userId, role: "owner" });
      return created;
    });
  }

  static async get(organizationId: string, userId: string) {
    const found = await OrganizationService.find(organizationId, userId);
    const teams = await db
      .select({ id: team.id, title: team.title })
      .from(team)
      .where(eq(team.organizationId, found.id))
      .orderBy(asc(team.createdAt));
    return { ...found, teams };
  }

  /** Only the fields in the body change (undefined = keep); an empty description clears it. */
  static async update(
    organizationId: string,
    userId: string,
    body: OrganizationModel["updateBody"]
  ) {
    const found = await OrganizationService.find(organizationId, userId);
    const title =
      body.title === undefined ? undefined : requireTitle(body.title);
    const description =
      body.description === undefined
        ? undefined
        : body.description.trim() || null;
    return one(
      await db
        .update(organization)
        .set({ title, description })
        .where(eq(organization.id, found.id))
        .returning({
          id: organization.id,
          title: organization.title,
          description: organization.description,
        })
    );
  }

  static async listMembers(organizationId: string, userId: string) {
    const found = await OrganizationService.find(organizationId, userId);
    return db
      .select({
        userId: userTable.id,
        name: userTable.name,
        email: userTable.email,
        role: organizationMembership.role,
      })
      .from(organizationMembership)
      .innerJoin(userTable, eq(organizationMembership.userId, userTable.id))
      .where(eq(organizationMembership.organizationId, found.id))
      .orderBy(asc(organizationMembership.createdAt));
  }

  /** Up to 10 users who are not members yet, by email or name prefix, for the invite form. */
  static async searchUsers(
    organizationId: string,
    userId: string,
    query: string
  ) {
    const found = await OrganizationService.find(organizationId, userId);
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
        organizationMembership,
        and(
          eq(organizationMembership.userId, userTable.id),
          eq(organizationMembership.organizationId, found.id)
        )
      )
      .where(
        and(
          isNull(organizationMembership.id),
          or(ilike(userTable.email, pattern), ilike(userTable.name, pattern))
        )
      )
      .orderBy(asc(userTable.email))
      .limit(10);
  }

  /** Owners and admins remove anyone but an owner; any member may remove themselves (leave). */
  static async removeMember(
    organizationId: string,
    userId: string,
    memberId: string
  ) {
    const found = await OrganizationService.find(organizationId, userId);
    const actorRole = await OrganizationService.role(found.id, userId);
    if (memberId !== userId && actorRole === "member") {
      throw status(403, "Forbidden");
    }
    const targetRole = await OrganizationService.role(found.id, memberId);
    if (!targetRole) {
      throw status(404, "Not Found");
    }
    if (targetRole === "owner") {
      throw status(409, "The owner cannot be removed");
    }
    await db
      .delete(organizationMembership)
      .where(
        and(
          eq(organizationMembership.organizationId, found.id),
          eq(organizationMembership.userId, memberId)
        )
      );
  }

  /** Only the owner deletes an organization; its teams, tasks, documents and memberships go with it (ON DELETE CASCADE). */
  static async remove(organizationId: string, userId: string) {
    const found = await OrganizationService.find(organizationId, userId);
    if ((await OrganizationService.role(found.id, userId)) !== "owner") {
      throw status(403, "Forbidden");
    }
    // shortcut: uploaded files stay in storage, as when a team is deleted.
    await db.delete(organization).where(eq(organization.id, found.id));
  }

  /** Tasks of all the organization's teams. */
  static async listTasks(organizationId: string, userId: string) {
    const found = await OrganizationService.find(organizationId, userId);
    return db
      .select({
        id: task.id,
        title: task.title,
        statusId: task.statusId,
        statusTitle: statusTable.title,
        statusColor: statusTable.color,
        teamId: team.id,
        teamTitle: team.title,
        assigneeId: task.assigneeId,
        assigneeName: userTable.name,
      })
      .from(task)
      .innerJoin(team, eq(task.teamId, team.id))
      .leftJoin(statusTable, eq(task.statusId, statusTable.id))
      .leftJoin(userTable, eq(task.assigneeId, userTable.id))
      .where(eq(team.organizationId, found.id))
      .orderBy(asc(task.createdAt), asc(task.id));
  }
}
