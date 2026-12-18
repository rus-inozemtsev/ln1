import { timingSafeEqual } from "node:crypto";
import { and, eq, isNull, like, lt } from "drizzle-orm";
import { status } from "elysia";
import { db } from "@/db";
import { organization, team, telegramChat, verification } from "@/db/tables";
import { env } from "@/lib/env";
import { OrganizationService } from "@/modules/organization/service";
import { TeamService } from "@/modules/team/service";

/** Where a chat is linked: the organization itself (`teamId` null) or one of its teams. */
export interface ChatTarget {
  organizationId: string;
  teamId: string | null;
}

const CODE_PREFIX = "telegram-link:";
const CODE_TTL_MS = 15 * 60 * 1000;

/** Calls the Bot API; returns `result`, or null when Telegram answers with an error. */
async function callTelegram<T>(
  method: string,
  body: Record<string, unknown>
): Promise<T | null> {
  const res = await fetch(
    `https://api.telegram.org/bot${env.botToken}/${method}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }
  ).catch(() => null);
  const json = (await res?.json().catch(() => null)) as {
    ok: boolean;
    result: T;
  } | null;
  return json?.ok ? json.result : null;
}

let botUsername: Promise<string> | undefined;
function getBotUsername() {
  botUsername ??= callTelegram<{ username: string }>("getMe", {}).then((me) => {
    if (!me) {
      botUsername = undefined;
      throw new Error("Telegram getMe failed");
    }
    return me.username;
  });
  return botUsername;
}

/** The bot leaves a chat that is no longer linked; a failure (already gone) is fine. */
function leaveChat(chatId: string) {
  return callTelegram("leaveChat", { chat_id: chatId });
}

function chatWhere(target: ChatTarget) {
  return target.teamId
    ? eq(telegramChat.teamId, target.teamId)
    : and(
        eq(telegramChat.organizationId, target.organizationId),
        isNull(telegramChat.teamId)
      );
}

/** Title of the organization or team, or null when it no longer exists. */
async function targetTitle(target: ChatTarget) {
  const [row] = target.teamId
    ? await db
        .select({ title: team.title })
        .from(team)
        .where(eq(team.id, target.teamId))
        .limit(1)
    : await db
        .select({ title: organization.title })
        .from(organization)
        .where(eq(organization.id, target.organizationId))
        .limit(1);
  return row?.title ?? null;
}

export type LinkResult =
  | { result: "linked"; title: string }
  | { result: "taken"; title: string }
  | { result: "expired" };

export abstract class TelegramService {
  /**
   * The organization (`teamId` null) or team whose chat the member works with, and whether they may
   * change it (owners and admins only). 404 when the user is not a member or the team is not in the organization.
   */
  static async findTarget(
    organizationId: string,
    teamId: string | null,
    userId: string
  ) {
    if (teamId) {
      await TeamService.find(organizationId, teamId, userId);
    } else {
      await OrganizationService.find(organizationId, userId);
    }
    const role = await OrganizationService.role(organizationId, userId);
    const target: ChatTarget = { organizationId, teamId };
    return { target, canManage: role === "owner" || role === "admin" };
  }

  static async get(
    organizationId: string,
    teamId: string | null,
    userId: string
  ) {
    const found = await TelegramService.findTarget(
      organizationId,
      teamId,
      userId
    );
    return {
      chat: await TelegramService.getLinkedChat(found.target),
      canManage: found.canManage,
    };
  }

  /** The target, when the user may change its chat; 403 otherwise. */
  static async manage(
    organizationId: string,
    teamId: string | null,
    userId: string
  ) {
    const found = await TelegramService.findTarget(
      organizationId,
      teamId,
      userId
    );
    if (!found.canManage) {
      throw status(403, "Forbidden");
    }
    return found.target;
  }

  static async getLinkedChat(target: ChatTarget) {
    const [row] = await db
      .select({ title: telegramChat.title })
      .from(telegramChat)
      .where(chatWhere(target))
      .limit(1);
    return row ?? null;
  }

  /** A one-time `t.me` link that adds the bot to a group and links it to `target`. */
  static async createLinkUrl(target: ChatTarget) {
    const now = new Date();
    await db
      .delete(verification)
      .where(
        and(
          like(verification.identifier, `${CODE_PREFIX}%`),
          lt(verification.expiresAt, now)
        )
      );
    // `startgroup` allows up to 64 chars of A-Z a-z 0-9 _ -
    const code =
      Bun.randomUUIDv7().replaceAll("-", "") +
      crypto.randomUUID().replaceAll("-", "");
    await db.insert(verification).values({
      id: Bun.randomUUIDv7(),
      identifier: CODE_PREFIX + code,
      value: JSON.stringify(target),
      expiresAt: new Date(now.getTime() + CODE_TTL_MS),
      createdAt: now,
      updatedAt: now,
    });
    return `https://t.me/${await getBotUsername()}?startgroup=${code}`;
  }

  /** Uses up `code` and links the chat; a chat linked elsewhere is never moved. */
  static async linkChat(
    code: string,
    chatId: string,
    chatTitle: string
  ): Promise<LinkResult> {
    const [row] = await db
      .delete(verification)
      .where(eq(verification.identifier, CODE_PREFIX + code))
      .returning({
        value: verification.value,
        expiresAt: verification.expiresAt,
      });
    if (!row || row.expiresAt < new Date()) {
      return { result: "expired" };
    }
    const target = JSON.parse(row.value) as ChatTarget;
    const title = await targetTitle(target);
    if (!title) {
      return { result: "expired" };
    }

    const [existing] = await db
      .select({
        organizationId: telegramChat.organizationId,
        teamId: telegramChat.teamId,
      })
      .from(telegramChat)
      .where(eq(telegramChat.chatId, chatId))
      .limit(1);
    if (existing) {
      const same =
        existing.organizationId === target.organizationId &&
        existing.teamId === target.teamId;
      return {
        result: same ? "linked" : "taken",
        title: same ? title : ((await targetTitle(existing)) ?? ""),
      };
    }

    // The newer link wins: the target's previous chat is dropped and the bot leaves it.
    const old = await db.transaction(async (tx) => {
      const [dropped] = await tx
        .delete(telegramChat)
        .where(chatWhere(target))
        .returning({ chatId: telegramChat.chatId });
      await tx
        .insert(telegramChat)
        .values({ chatId, title: chatTitle, ...target });
      return dropped;
    });
    if (old) {
      await leaveChat(old.chatId);
    }
    return { result: "linked", title };
  }

  /** Unlinks the target's chat from ln1 and makes the bot leave it. */
  static async unlinkTarget(target: ChatTarget) {
    const [old] = await db
      .delete(telegramChat)
      .where(chatWhere(target))
      .returning({ chatId: telegramChat.chatId });
    if (old) {
      await leaveChat(old.chatId);
    }
  }

  /** The bot was removed from the chat in Telegram. */
  static async unlinkChat(chatId: string) {
    await db.delete(telegramChat).where(eq(telegramChat.chatId, chatId));
  }

  /** Telegram turned a group into a supergroup with a new id. */
  static async migrateChat(chatId: string, newChatId: string) {
    await db
      .update(telegramChat)
      .set({ chatId: newChatId })
      .where(eq(telegramChat.chatId, chatId));
  }

  /** Posts a new issue's title and link to its team's chat, if the team has one. */
  static async notifyIssueCreated(
    organizationId: string,
    created: { id: string; title: string; teamId: string }
  ) {
    const [chat] = await db
      .select({ chatId: telegramChat.chatId })
      .from(telegramChat)
      .where(eq(telegramChat.teamId, created.teamId))
      .limit(1);
    if (!chat) {
      return;
    }
    await callTelegram("sendMessage", {
      chat_id: chat.chatId,
      text: `New issue: ${created.title}\n${env.appUrl}/${organizationId}/${created.teamId}/${created.id}`,
      // The page needs a sign-in, so a preview would only show the login screen.
      link_preview_options: { is_disabled: true },
    });
  }

  /** Whether a request carries the secret shared with the bot. */
  static isBotSecret(value: string | null) {
    const a = Buffer.from(value ?? "");
    const b = Buffer.from(env.botApiSecret);
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
