import { and, eq, sql } from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import { status as statusTable } from "@/db/tables";
import { isUuid } from "@/lib/is-uuid";
import { one } from "@/lib/one";
import { requireTitle } from "@/lib/require-title";
import type { StatusModel } from "@/modules/status/model";
import { TeamService } from "@/modules/team/service";

type StatusBody = typeof StatusModel.statusBody.static;

export abstract class StatusService {
  /** Whether `statusId` is a status (board column) of the team. */
  static async isTeamStatus(teamId: string, statusId: string) {
    if (!isUuid(statusId)) {
      return false;
    }
    const [row] = await db
      .select({ id: statusTable.id })
      .from(statusTable)
      .where(and(eq(statusTable.id, statusId), eq(statusTable.teamId, teamId)))
      .limit(1);
    return Boolean(row);
  }

  static async list(organizationId: string, teamId: string, userId: string) {
    const found = await TeamService.find(organizationId, teamId, userId);
    return TeamService.statuses(found.id);
  }

  static async create(
    organizationId: string,
    teamId: string,
    userId: string,
    body: StatusBody
  ) {
    const found = await TeamService.find(organizationId, teamId, userId);
    const title = requireTitle(body.title);
    return one(
      await db
        .insert(statusTable)
        .values({
          title,
          color: body.color,
          teamId: found.id,
          // New statuses go last.
          position: sql`(SELECT coalesce(max(${statusTable.position}), -1) + 1 FROM ${statusTable} WHERE ${statusTable.teamId} = ${found.id})`,
        })
        .returning({
          id: statusTable.id,
          title: statusTable.title,
          color: statusTable.color,
        })
    );
  }

  /** `ids` must list every status of the team once, in the new order. */
  static async reorder(
    organizationId: string,
    teamId: string,
    userId: string,
    order: string[]
  ) {
    const found = await TeamService.find(organizationId, teamId, userId);
    const current = await db
      .select({ id: statusTable.id })
      .from(statusTable)
      .where(eq(statusTable.teamId, found.id));
    const ids = new Set(order);
    if (
      ids.size !== order.length ||
      ids.size !== current.length ||
      current.some((s) => !ids.has(s.id))
    ) {
      throw status(422, "ids must list every status of the team once");
    }
    await db.transaction(async (tx) => {
      await Promise.all(
        order.map((id, position) =>
          tx.update(statusTable).set({ position }).where(eq(statusTable.id, id))
        )
      );
    });
  }

  static async update(
    organizationId: string,
    teamId: string,
    statusId: string,
    userId: string,
    body: StatusBody
  ) {
    const found = await TeamService.find(organizationId, teamId, userId);
    if (!isUuid(statusId)) {
      throw status(404, "Not Found");
    }
    const title = requireTitle(body.title);
    const [updated] = await db
      .update(statusTable)
      .set({ title, color: body.color })
      .where(
        and(eq(statusTable.id, statusId), eq(statusTable.teamId, found.id))
      )
      .returning({
        id: statusTable.id,
        title: statusTable.title,
        color: statusTable.color,
      });
    if (!updated) {
      throw status(404, "Not Found");
    }
    return updated;
  }

  static async remove(
    organizationId: string,
    teamId: string,
    statusId: string,
    userId: string
  ) {
    const found = await TeamService.find(organizationId, teamId, userId);
    if (!isUuid(statusId)) {
      throw status(404, "Not Found");
    }
    const [deleted] = await db
      .delete(statusTable)
      .where(
        and(eq(statusTable.id, statusId), eq(statusTable.teamId, found.id))
      )
      .returning({ id: statusTable.id });
    if (!deleted) {
      throw status(404, "Not Found");
    }
    return deleted;
  }
}
