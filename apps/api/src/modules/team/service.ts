import { and, asc, eq } from "drizzle-orm";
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
import { OrganizationService } from "@/modules/organization/service";
import type { TeamModel } from "@/modules/team/model";

/** Kanban columns every new team starts with, in board order. */
const DEFAULT_STATUSES = ["Backlog", "Todo", "In Progress", "Done", "Canceled"];

export abstract class TeamService {
  /** The team when it is in the organization and `userId` is a member of that; 404 otherwise. */
  static async find(organizationId: string, teamId: string, userId: string) {
    const [row] =
      isUuid(organizationId) && isUuid(teamId)
        ? await db
            .select({
              id: team.id,
              title: team.title,
              description: team.description,
              organizationId: team.organizationId,
            })
            .from(team)
            .innerJoin(organization, eq(team.organizationId, organization.id))
            .innerJoin(
              organizationMembership,
              OrganizationService.memberOf(userId)
            )
            .where(
              and(eq(team.id, teamId), eq(team.organizationId, organizationId))
            )
            .limit(1)
        : [];
    if (!row) {
      throw status(404, "Not Found");
    }
    return row;
  }

  static async create(
    organizationId: string,
    userId: string,
    rawTitle: string
  ) {
    const found = await OrganizationService.find(organizationId, userId);
    const title = requireTitle(rawTitle);
    return db.transaction(async (tx) => {
      const created = one(
        await tx
          .insert(team)
          .values({ title, organizationId: found.id })
          .returning({
            id: team.id,
            title: team.title,
            organizationId: team.organizationId,
          })
      );
      await tx.insert(statusTable).values(
        DEFAULT_STATUSES.map((statusTitle, position) => ({
          title: statusTitle,
          teamId: created.id,
          position,
        }))
      );
      return created;
    });
  }

  /** The team's statuses in board order. */
  static statuses(teamId: string) {
    return db
      .select({
        id: statusTable.id,
        title: statusTable.title,
        color: statusTable.color,
      })
      .from(statusTable)
      .where(eq(statusTable.teamId, teamId))
      .orderBy(
        asc(statusTable.position),
        asc(statusTable.createdAt),
        asc(statusTable.id)
      );
  }

  /** The team with its statuses and its tasks, both in board order. */
  static async get(organizationId: string, teamId: string, userId: string) {
    const found = await TeamService.find(organizationId, teamId, userId);
    const [statuses, tasks] = await Promise.all([
      TeamService.statuses(found.id),
      db
        .select({
          id: task.id,
          title: task.title,
          statusId: task.statusId,
          statusTitle: statusTable.title,
          statusColor: statusTable.color,
          teamId: task.teamId,
          assigneeId: task.assigneeId,
          assigneeName: userTable.name,
        })
        .from(task)
        .leftJoin(statusTable, eq(task.statusId, statusTable.id))
        .leftJoin(userTable, eq(task.assigneeId, userTable.id))
        .where(eq(task.teamId, found.id))
        .orderBy(asc(task.position), asc(task.createdAt), asc(task.id)),
    ]);
    return { ...found, statuses, tasks };
  }

  /** Only the fields in the body change (undefined = keep); an empty description clears it. */
  static async update(
    organizationId: string,
    teamId: string,
    userId: string,
    body: TeamModel["updateBody"]
  ) {
    const found = await TeamService.find(organizationId, teamId, userId);
    const title =
      body.title === undefined ? undefined : requireTitle(body.title);
    const description =
      body.description === undefined
        ? undefined
        : body.description.trim() || null;
    return one(
      await db
        .update(team)
        .set({ title, description })
        .where(eq(team.id, found.id))
        .returning({
          id: team.id,
          title: team.title,
          description: team.description,
          organizationId: team.organizationId,
        })
    );
  }

  static async remove(organizationId: string, teamId: string, userId: string) {
    const found = await TeamService.find(organizationId, teamId, userId);
    // Tasks, statuses, documents, folders, notifications and chat links go with it (ON DELETE CASCADE).
    // shortcut: files uploaded into its tasks and documents stay in storage, like for deleted documents.
    await db.delete(team).where(eq(team.id, found.id));
  }
}
