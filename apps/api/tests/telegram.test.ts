import { expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { team, telegramChat, verification, workspace } from "@/db/tables";
import { TelegramService } from "@/modules/telegram/service";
import { telegramBotController } from "@/modules/telegram";
import { call, createUser } from "@tests/support";

const { getLinkedChat, linkChat, migrateChat, unlinkChat } = TelegramService;

const now = new Date();
const userId = await createUser();
const [w] = await db.insert(workspace).values({ title: "Acme", userId }).returning();
const [t1] = await db.insert(team).values({ title: "Design", workspaceId: w!.id }).returning();
const ws = { workspaceId: w!.id, teamId: null };
const tm = { workspaceId: w!.id, teamId: t1!.id };

async function code(target: object, ttlMs = 60_000) {
  const c = Bun.randomUUIDv7().replaceAll("-", "");
  await db.insert(verification).values({
    id: c,
    identifier: `telegram-link:${c}`,
    value: JSON.stringify(target),
    expiresAt: new Date(Date.now() + ttlMs),
    createdAt: now,
    updatedAt: now,
  });
  return c;
}

test("links once, rejects expired and reused codes", async () => {
  expect(await linkChat(await code(ws, -1), "-100", "Old")).toEqual({ result: "expired" });
  const c = await code(ws);
  expect(await linkChat(c, "-100", "Group")).toEqual({ result: "linked", title: "Acme" });
  expect(await linkChat(c, "-100", "Group")).toEqual({ result: "expired" });
  expect(await getLinkedChat(ws)).toEqual({ title: "Group" });
});

test("a chat linked to the workspace is not moved to a team", async () => {
  expect(await linkChat(await code(tm), "-100", "Group")).toEqual({
    result: "taken",
    title: "Acme",
  });
  expect(await getLinkedChat(tm)).toBeNull();
});

test("the newer link replaces the target's chat", async () => {
  expect(await linkChat(await code(ws), "-200", "New")).toEqual({
    result: "linked",
    title: "Acme",
  });
  const rows = await db.select().from(telegramChat).where(eq(telegramChat.workspaceId, w!.id));
  expect(rows.map((r) => r.chatId)).toEqual(["-200"]);
});

test("migrate and unlink follow the chat id", async () => {
  await migrateChat("-200", "-300");
  expect(await getLinkedChat(ws)).toEqual({ title: "New" });
  await unlinkChat("-300");
  expect(await getLinkedChat(ws)).toBeNull();
});

test("members see the chat, only owners and admins change it", async () => {
  const owner = await createUser();
  const workspace = (await call("POST", "/workspace", { body: { title: "WS" }, userId: owner }))
    .json;
  expect(await call("GET", `/workspace/${workspace.id}/telegram`, { userId: owner })).toEqual({
    status: 200,
    json: { chat: null, canManage: true },
  });
  expect((await call("GET", `/workspace/${workspace.id}/telegram`, { userId })).status).toBe(404);
  expect((await call("DELETE", `/workspace/${workspace.id}/telegram`, { userId })).status).toBe(
    404,
  );
});

test("bot routes are a 404 without the shared secret", async () => {
  const body = { chatId: "-1" };
  expect(
    (await call("POST", "/internal/telegram/unlink", { body, app: telegramBotController })).status,
  ).toBe(404);
});
