import { and, count, desc, eq, inArray, isNull } from "drizzle-orm";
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
  /**
   * Invites an email. A verified account with it gets a notification at once; otherwise the
   * invite waits for `claim`. Either way an email links to `/invite/<id>`.
   */
  static async create(workspaceId: string, userId: string, rawEmail: string) {
    const found = await WorkspaceService.find(workspaceId, userId);
    const email = rawEmail.trim().toLowerCase();
    const [invitee] = await db
      .select({
        id: userTable.id,
        name: userTable.name,
        emailVerified: userTable.emailVerified,
      })
      .from(userTable)
      .where(eq(userTable.email, email))
      .limit(1);
    if (invitee && (await WorkspaceService.isMember(found.id, invitee.id))) {
      throw status(409, "Already a member");
    }
    // Only a verified email binds: else whoever signed up with someone else's address would get it.
    const inviteeId = invitee?.emailVerified ? invitee.id : null;
    const [created] = await db
      .insert(invite)
      .values({
        workspaceId: found.id,
        email,
        userId: inviteeId,
        invitedById: userId,
      })
      .onConflictDoNothing()
      .returning({ id: invite.id });
    if (!created) {
      throw status(409, "Already invited");
    }
    const url = `/invite/${created.id}`;
    if (inviteeId) {
      await InviteService.notify(inviteeId, found.title, url);
    }
    const [from] = await db
      .select({ name: userTable.name })
      .from(userTable)
      .where(eq(userTable.id, userId));
    const by = `${from?.name ?? "Someone"} invited you to the workspace ${found.title} on LN1.`;
    // A failed email must not fail the invite: the invite page still works.
    await sendEmail(
      email,
      `Join ${found.title} on LN1`,
      emailLayout(
        invitee
          ? {
              heading: `Join ${found.title}`,
              paragraphs: [`Hi ${invitee.name}, ${by}`],
              button: { label: "View invite", url: `${env.appUrl}${url}` },
              footnote:
                "Not interested? Decline it on the invite page, or ignore this email.",
            }
          : {
              heading: `Join ${found.title}`,
              paragraphs: [
                `Hi, ${by}`,
                `Create an LN1 account with ${email} and confirm it to see the invite.`,
              ],
              button: {
                label: "Sign up and join",
                url: `${env.appUrl}/signup?${new URLSearchParams({ next: url })}`,
              },
              footnote:
                "Not interested? Ignore this email: no account is made without you.",
            }
      )
    ).catch((error) => console.error("Invite email failed:", error));
    return { id: created.id, email, userId: inviteeId };
  }

  /** No workspaceId: the invitee is not a member yet, so it shows among their personal notifications. */
  static async notify(userId: string, workspaceTitle: string, url: string) {
    await db.insert(notification).values({
      userId,
      type: "invite_created",
      title: workspaceTitle,
      url,
    });
  }

  /** Binds invites waiting for this email to the account once the email is verified, and notifies it. */
  static async claim(account: {
    id: string;
    email: string;
    emailVerified: boolean;
  }) {
    if (!account.emailVerified) {
      return;
    }
    const claimed = await db
      .update(invite)
      .set({ userId: account.id })
      .where(
        and(
          eq(invite.email, account.email.toLowerCase()),
          isNull(invite.userId)
        )
      )
      .returning({ id: invite.id });
    if (claimed.length === 0) {
      return;
    }
    const rows = await db
      .select({ id: invite.id, title: workspace.title })
      .from(invite)
      .innerJoin(workspace, eq(invite.workspaceId, workspace.id))
      .where(
        inArray(
          invite.id,
          claimed.map((c) => c.id)
        )
      );
    await db.insert(notification).values(
      rows.map(({ id, title }) => ({
        userId: account.id,
        type: "invite_created" as const,
        title,
        url: `/invite/${id}`,
      }))
    );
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
      const [waiting] = isUuid(inviteId)
        ? await db
            .select({ id: invite.id })
            .from(invite)
            .innerJoin(userTable, eq(userTable.email, invite.email))
            .where(
              and(
                eq(invite.id, inviteId),
                eq(userTable.id, userId),
                isNull(invite.userId)
              )
            )
            .limit(1)
        : [];
      throw waiting
        ? status(403, "Confirm your email first")
        : status(404, "Not Found");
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
