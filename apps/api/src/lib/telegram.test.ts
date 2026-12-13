// Run with a throwaway database: DB_FILE_NAME=/tmp/ln1-test.db bun test src/lib/telegram.test.ts
import { expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { team, telegramChat, user, verification, workspace } from "@/db/tables";
import { getLinkedChat, linkChat, migrateChat, unlinkChat } from "@/lib/telegram";

if (!process.env.DB_FILE_NAME) throw new Error("Set DB_FILE_NAME to a throwaway database");

const now = new Date();
const [u] = await db
  .insert(user)
  .values({
    id: Bun.randomUUIDv7(),
    name: "u",
    email: `${Bun.randomUUIDv7()}@x`,
    emailVerified: false,
    createdAt: now,
    updatedAt: now,
  })
  .returning();
const [w] = await db.insert(workspace).values({ title: "Acme", userId: u!.id }).returning();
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
