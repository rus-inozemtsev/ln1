import { and, count, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import {
  notification,
  organization,
  organizationMembership,
  team,
} from "@/db/tables";
import type { NotificationModel } from "@/modules/notification/model";

function inScope(userId: string, scope: NotificationModel["scope"]) {
  return and(
    eq(notification.userId, userId),
    scope.teamId ? eq(notification.teamId, scope.teamId) : undefined,
    scope.organizationId
      ? eq(notification.organizationId, scope.organizationId)
      : undefined
  );
}

export abstract class NotificationService {
  /** Notifies the members of the organization about something in one of its teams. */
  static async notifyMembers(
    organizationId: string,
    teamId: string,
    values: Pick<typeof notification.$inferInsert, "type" | "title" | "url">
  ) {
    // shortcut: every member, the author included, so a one-person organization can see it work; narrow to subscribers later.
    const members = await db
      .select({ userId: organizationMembership.userId })
      .from(organizationMembership)
      .where(eq(organizationMembership.organizationId, organizationId));
    await db.insert(notification).values(
      members.map(({ userId }) => ({
        userId,
        organizationId,
        teamId,
        ...values,
      }))
    );
  }

  static list(userId: string, scope: NotificationModel["scope"]) {
    return (
      db
        .select({
          id: notification.id,
          type: notification.type,
          title: notification.title,
          url: notification.url,
          readAt: notification.readAt,
          createdAt: notification.createdAt,
          organizationId: notification.organizationId,
          organizationTitle: organization.title,
          teamId: notification.teamId,
          teamTitle: team.title,
        })
        .from(notification)
        .leftJoin(
          organization,
          eq(notification.organizationId, organization.id)
        )
        .leftJoin(team, eq(notification.teamId, team.id))
        .where(inScope(userId, scope))
        .orderBy(desc(notification.createdAt), desc(notification.id))
        // shortcut: newest 100 only; add paging when someone needs older ones.
        .limit(100)
    );
  }

  /** Unread counts per organization and team; the app sums them for each list. */
  static unread(userId: string) {
    return db
      .select({
        organizationId: notification.organizationId,
        teamId: notification.teamId,
        count: count(),
      })
      .from(notification)
      .where(and(eq(notification.userId, userId), isNull(notification.readAt)))
      .groupBy(notification.organizationId, notification.teamId);
  }

  /** Marks the same notifications `list` gives for this scope as read. */
  static async markRead(userId: string, scope: NotificationModel["scope"]) {
    await db
      .update(notification)
      .set({ readAt: new Date() })
      .where(and(inScope(userId, scope), isNull(notification.readAt)));
  }
}
