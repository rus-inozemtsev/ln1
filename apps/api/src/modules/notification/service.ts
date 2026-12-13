import { and, count, desc, eq, isNull } from "drizzle-orm";
import { db } from "@/db";
import {
  notification,
  team,
  workspace,
  workspaceMembership,
} from "@/db/tables";
import type { NotificationModel } from "@/modules/notification/model";

function inScope(userId: string, scope: NotificationModel["scope"]) {
  return and(
    eq(notification.userId, userId),
    scope.teamId ? eq(notification.teamId, scope.teamId) : undefined,
    scope.workspaceId
      ? eq(notification.workspaceId, scope.workspaceId)
      : undefined
  );
}

export abstract class NotificationService {
  /** Notifies the members of the workspace about something in one of its teams. */
  static async notifyMembers(
    workspaceId: string,
    teamId: string,
    values: Pick<typeof notification.$inferInsert, "type" | "title" | "url">
  ) {
    // shortcut: every member, the author included, so a one-person workspace can see it work; narrow to subscribers later.
    const members = await db
      .select({ userId: workspaceMembership.userId })
      .from(workspaceMembership)
      .where(eq(workspaceMembership.workspaceId, workspaceId));
    await db.insert(notification).values(
      members.map(({ userId }) => ({
        userId,
        workspaceId,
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
          workspaceId: notification.workspaceId,
          workspaceTitle: workspace.title,
          teamId: notification.teamId,
          teamTitle: team.title,
        })
        .from(notification)
        .leftJoin(workspace, eq(notification.workspaceId, workspace.id))
        .leftJoin(team, eq(notification.teamId, team.id))
        .where(inScope(userId, scope))
        .orderBy(desc(notification.createdAt), desc(notification.id))
        // shortcut: newest 100 only; add paging when someone needs older ones.
        .limit(100)
    );
  }

  /** Unread counts per workspace and team; the app sums them for each list. */
  static unread(userId: string) {
    return db
      .select({
        workspaceId: notification.workspaceId,
        teamId: notification.teamId,
        count: count(),
      })
      .from(notification)
      .where(and(eq(notification.userId, userId), isNull(notification.readAt)))
      .groupBy(notification.workspaceId, notification.teamId);
  }

  /** Marks the same notifications `list` gives for this scope as read. */
  static async markRead(userId: string, scope: NotificationModel["scope"]) {
    await db
      .update(notification)
      .set({ readAt: new Date() })
      .where(and(inScope(userId, scope), isNull(notification.readAt)));
  }
}
