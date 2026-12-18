import { and, asc, eq } from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import {
  issue,
  organization,
  organizationMembership,
  status as statusTable,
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
      .select({ id: statusTable.id, title: statusTable.title })
      .from(statusTable)
      .where(eq(statusTable.teamId, teamId))
      .orderBy(
        asc(statusTable.position),
        asc(statusTable.createdAt),
        asc(statusTable.id)
      );
  }

  /** The team with its statuses and its issues, both in board order. */
  static async get(organizationId: string, teamId: string, userId: string) {
    const found = await TeamService.find(organizationId, teamId, userId);
    const [statuses, issues] = await Promise.all([
      TeamService.statuses(found.id),
      db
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
        .orderBy(asc(issue.position), asc(issue.createdAt), asc(issue.id)),
    ]);
    return { ...found, statuses, issues };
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
    // Issues, statuses, documents, folders, notifications and chat links go with it (ON DELETE CASCADE).
    // shortcut: files uploaded into its issues and documents stay in storage, like for deleted documents.
    await db.delete(team).where(eq(team.id, found.id));
  }
}
