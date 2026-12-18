import {
  and,
  count,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  lt,
  lte,
  or,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { status } from "elysia";
import { db } from "@/db";
import {
  invite,
  notification,
  organization,
  organizationMembership,
  user as userTable,
} from "@/db/tables";
import { emailLayout } from "@/lib/email-layout";
import { env } from "@/lib/env";
import { inviteExpiry } from "@/lib/invite-expiry";
import { isUuid } from "@/lib/is-uuid";
import { one } from "@/lib/one";
import { sendEmail } from "@/lib/send-email";
import { OrganizationService } from "@/modules/organization/service";

const inviter = alias(userTable, "inviter");
const RESEND_AFTER_MS = 60_000;

export abstract class InviteService {
  /**
   * Invites an email. A verified account with it gets a notification at once; otherwise the
   * invite waits for `claim`. Either way an email links to `/invite/<id>`.
   */
  static async create(
    organizationId: string,
    userId: string,
    rawEmail: string
  ) {
    const found = await OrganizationService.find(organizationId, userId);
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
    if (invitee && (await OrganizationService.isMember(found.id, invitee.id))) {
      throw status(409, "Already a member");
    }
    // Only a verified email binds: else whoever signed up with someone else's address would get it.
    const inviteeId = invitee?.emailVerified ? invitee.id : null;
    // An expired invite to this email makes way for the new one; a live one still blocks it.
    const expired = await db
      .delete(invite)
      .where(
        and(
          eq(invite.organizationId, found.id),
          eq(invite.email, email),
          lte(invite.expiresAt, new Date())
        )
      )
      .returning({ id: invite.id });
    if (expired.length) {
      await db.delete(notification).where(
        inArray(
          notification.url,
          expired.map((e) => `/invite/${e.id}`)
        )
      );
    }
    const [created] = await db
      .insert(invite)
      .values({
        organizationId: found.id,
        email,
        userId: inviteeId,
        invitedById: userId,
      })
      .onConflictDoNothing()
      .returning({ id: invite.id, token: invite.token });
    if (!created) {
      throw status(409, "Already invited");
    }
    if (inviteeId) {
      await InviteService.notify(
        inviteeId,
        found.title,
        `/invite/${created.id}`
      );
    }
    // A failed email must not fail the invite: it can be resent.
    await InviteService.sendInviteEmail(created.id).catch((error) =>
      console.error("Invite email failed:", error)
    );
    return { id: created.id, email, userId: inviteeId };
  }

  /** Emails the invite's link with its token; to sign-up first when the email has no account. Throws when sending fails. */
  static async sendInviteEmail(inviteId: string) {
    const row = one(
      await db
        .select({
          email: invite.email,
          token: invite.token,
          organizationTitle: organization.title,
          invitedByName: inviter.name,
        })
        .from(invite)
        .innerJoin(organization, eq(invite.organizationId, organization.id))
        .innerJoin(inviter, eq(invite.invitedById, inviter.id))
        .where(eq(invite.id, inviteId))
    );
    const [account] = await db
      .select({ name: userTable.name })
      .from(userTable)
      .where(eq(userTable.email, row.email))
      .limit(1);
    const link = `/invite/${inviteId}?${new URLSearchParams({ token: row.token })}`;
    const title = row.organizationTitle;
    const by = `${row.invitedByName} invited you to the organization ${title} on LN1.`;
    await sendEmail(
      row.email,
      `Join ${title} on LN1`,
      emailLayout(
        account
          ? {
              heading: `Join ${title}`,
              paragraphs: [`Hi ${account.name}, ${by}`],
              button: { label: "View invite", url: `${env.appUrl}${link}` },
              footnote:
                "The invite is valid for 7 days. Not interested? Decline it on the invite page, or ignore this email.",
            }
          : {
              heading: `Join ${title}`,
              paragraphs: [
                `Hi, ${by}`,
                "Create an LN1 account to see the invite: any email or Google or GitHub will do.",
              ],
              button: {
                label: "Sign up and join",
                url: `${env.appUrl}/signup?${new URLSearchParams({ next: link })}`,
              },
              footnote:
                "The invite is valid for 7 days. Not interested? Ignore this email: no account is made without you.",
            }
      )
    );
  }

  /** Any member sends a pending invite's email again, which renews it for 7 days, once a minute at most; 502 when the email fails, which lifts the wait. */
  static async resend(
    organizationId: string,
    userId: string,
    inviteId: string
  ) {
    const found = await OrganizationService.find(organizationId, userId);
    if (!isUuid(inviteId)) {
      throw status(404, "Not Found");
    }
    const mine = and(
      eq(invite.id, inviteId),
      eq(invite.organizationId, found.id)
    );
    // One update both checks and takes the minute, so two clicks at once send one email.
    const [row] = await db
      .update(invite)
      .set({ sentAt: new Date(), expiresAt: inviteExpiry() })
      .where(
        and(mine, lt(invite.sentAt, new Date(Date.now() - RESEND_AFTER_MS)))
      )
      .returning({ id: invite.id });
    if (!row) {
      const [exists] = await db
        .select({ id: invite.id })
        .from(invite)
        .where(mine);
      throw exists
        ? status(429, "Wait a minute before resending")
        : status(404, "Not Found");
    }
    await InviteService.sendInviteEmail(row.id).catch(async (error) => {
      console.error("Invite email failed:", error);
      // Nothing went out, so the next click may try again at once.
      await db
        .update(invite)
        .set({ sentAt: new Date(0) })
        .where(eq(invite.id, row.id));
      throw status(502, "Could not send the email");
    });
  }

  /** No organizationId: the invitee is not a member yet, so it shows among their personal notifications. */
  static async notify(userId: string, organizationTitle: string, url: string) {
    await db.insert(notification).values({
      userId,
      type: "invite_created",
      title: organizationTitle,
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
      .select({ id: invite.id, title: organization.title })
      .from(invite)
      .innerJoin(organization, eq(invite.organizationId, organization.id))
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
      .select({ id: invite.id, organizationId: invite.organizationId })
      .from(invite)
      .where(and(eq(invite.userId, userId), gt(invite.expiresAt, new Date())))
      .orderBy(desc(invite.createdAt));
  }

  /**
   * The invite with what the invitee needs to decide: for its account, or, while it has none,
   * for whoever brings the emailed `token`. 404 for anyone else.
   */
  static async get(inviteId: string, userId: string, token?: string) {
    const [row] = isUuid(inviteId)
      ? await db
          .select({
            id: invite.id,
            createdAt: invite.createdAt,
            expiresAt: invite.expiresAt,
            organizationId: organization.id,
            organizationTitle: organization.title,
            organizationDescription: organization.description,
            invitedByName: inviter.name,
            invitedByEmail: inviter.email,
          })
          .from(invite)
          .innerJoin(organization, eq(invite.organizationId, organization.id))
          .innerJoin(inviter, eq(invite.invitedById, inviter.id))
          .where(
            and(
              eq(invite.id, inviteId),
              gt(invite.expiresAt, new Date()),
              or(
                eq(invite.userId, userId),
                token
                  ? and(isNull(invite.userId), eq(invite.token, token))
                  : undefined
              )
            )
          )
          .limit(1)
      : [];
    if (!row) {
      throw status(404, "Not Found");
    }
    const [members] = await db
      .select({ count: count() })
      .from(organizationMembership)
      .where(eq(organizationMembership.organizationId, row.organizationId));
    return { ...row, memberCount: members?.count ?? 0 };
  }

  /** Makes the invitee an `admin` of the organization and deletes the invite. */
  static async accept(inviteId: string, userId: string, token?: string) {
    const found = await InviteService.get(inviteId, userId, token);
    await db.transaction(async (tx) => {
      await tx
        .insert(organizationMembership)
        .values({ organizationId: found.organizationId, userId, role: "admin" })
        .onConflictDoNothing();
      await tx.delete(invite).where(eq(invite.id, found.id));
    });
    return { organizationId: found.organizationId };
  }

  static async decline(inviteId: string, userId: string, token?: string) {
    const found = await InviteService.get(inviteId, userId, token);
    await db.delete(invite).where(eq(invite.id, found.id));
  }

  /** The organization's pending invites, for its members; the token stays out. */
  static async listForOrganization(organizationId: string, userId: string) {
    const found = await OrganizationService.find(organizationId, userId);
    return db
      .select({
        id: invite.id,
        email: invite.email,
        createdAt: invite.createdAt,
        expiresAt: invite.expiresAt,
        invitedByName: inviter.name,
      })
      .from(invite)
      .innerJoin(inviter, eq(invite.invitedById, inviter.id))
      .where(eq(invite.organizationId, found.id))
      .orderBy(desc(invite.createdAt));
  }

  /** Any member withdraws an invite; its notification goes with it. */
  static async revoke(
    organizationId: string,
    userId: string,
    inviteId: string
  ) {
    const found = await OrganizationService.find(organizationId, userId);
    const [deleted] = isUuid(inviteId)
      ? await db
          .delete(invite)
          .where(
            and(eq(invite.id, inviteId), eq(invite.organizationId, found.id))
          )
          .returning({ id: invite.id })
      : [];
    if (!deleted) {
      throw status(404, "Not Found");
    }
    await db
      .delete(notification)
      .where(eq(notification.url, `/invite/${deleted.id}`));
  }
}
