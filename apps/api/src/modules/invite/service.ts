import { and, count, desc, eq } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { status } from "elysia";
import { db } from "@/db";
import {
  invite,
  notification,
  user as userTable,
  workspace,
  workspaceMembership,
} from "@/db/tables";
import { emailLayout } from "@/lib/email-layout";
import { env } from "@/lib/env";
import { isUuid } from "@/lib/is-uuid";
import { sendEmail } from "@/lib/send-email";
import { WorkspaceService } from "@/modules/workspace/service";

const inviter = alias(userTable, "inviter");

export abstract class InviteService {
  /** Invites an existing user by email: a notification and an email lead them to `/invite/<id>`. */
  static async create(workspaceId: string, userId: string, rawEmail: string) {
    const found = await WorkspaceService.find(workspaceId, userId);
    const email = rawEmail.trim().toLowerCase();
    const [invitee] = await db
      .select({
        id: userTable.id,
        name: userTable.name,
        email: userTable.email,
      })
      .from(userTable)
      .where(eq(userTable.email, email))
      .limit(1);
    if (!invitee) {
      throw status(422, "User not found");
    }
    if (await WorkspaceService.isMember(found.id, invitee.id)) {
      throw status(409, "Already a member");
    }
    const [created] = await db
      .insert(invite)
      .values({
        workspaceId: found.id,
        userId: invitee.id,
        invitedById: userId,
      })
      .onConflictDoNothing()
      .returning({ id: invite.id });
    if (!created) {
      throw status(409, "Already invited");
    }
    const url = `/invite/${created.id}`;
    // No workspaceId: the invitee is not a member yet, so it shows among their personal notifications.
    await db.insert(notification).values({
      userId: invitee.id,
      type: "invite_created",
      title: found.title,
      url,
    });
    const [from] = await db
      .select({ name: userTable.name })
      .from(userTable)
      .where(eq(userTable.id, userId));
    // A failed email must not fail the invite: the notification is there.
    await sendEmail(
      invitee.email,
      `Join ${found.title} on LN1`,
      emailLayout({
        heading: `Join ${found.title}`,
        paragraphs: [
          `Hi ${invitee.name}, ${from?.name ?? "someone"} invited you to the workspace ${found.title} on LN1.`,
        ],
        button: { label: "View invite", url: `${env.appUrl}${url}` },
        footnote:
          "Not interested? Decline it on the invite page, or ignore this email.",
      })
    ).catch((error) => console.error("Invite email failed:", error));
    return {
      id: created.id,
      userId: invitee.id,
      name: invitee.name,
      email: invitee.email,
    };
  }

  /** The signed-in user's pending invites, newest first. */
  static listMine(userId: string) {
    return db
      .select({ id: invite.id, workspaceId: invite.workspaceId })
      .from(invite)
      .where(eq(invite.userId, userId))
      .orderBy(desc(invite.createdAt));
  }

  /** The invite with what the invitee needs to decide; 404 for anyone but the invitee. */
  static async get(inviteId: string, userId: string) {
    const [row] = isUuid(inviteId)
      ? await db
          .select({
            id: invite.id,
            createdAt: invite.createdAt,
            workspaceId: workspace.id,
            workspaceTitle: workspace.title,
            workspaceDescription: workspace.description,
            invitedByName: inviter.name,
            invitedByEmail: inviter.email,
          })
          .from(invite)
          .innerJoin(workspace, eq(invite.workspaceId, workspace.id))
          .innerJoin(inviter, eq(invite.invitedById, inviter.id))
          .where(and(eq(invite.id, inviteId), eq(invite.userId, userId)))
          .limit(1)
      : [];
    if (!row) {
      throw status(404, "Not Found");
    }
    const [members] = await db
      .select({ count: count() })
      .from(workspaceMembership)
      .where(eq(workspaceMembership.workspaceId, row.workspaceId));
    return { ...row, memberCount: members?.count ?? 0 };
  }

  /** Makes the invitee an `admin` of the workspace and deletes the invite. */
  static async accept(inviteId: string, userId: string) {
    const found = await InviteService.get(inviteId, userId);
    await db.transaction(async (tx) => {
      await tx
        .insert(workspaceMembership)
        .values({ workspaceId: found.workspaceId, userId, role: "admin" })
        .onConflictDoNothing();
      await tx.delete(invite).where(eq(invite.id, found.id));
    });
    return { workspaceId: found.workspaceId };
  }

  static async decline(inviteId: string, userId: string) {
    const found = await InviteService.get(inviteId, userId);
    await db.delete(invite).where(eq(invite.id, found.id));
  }
}
