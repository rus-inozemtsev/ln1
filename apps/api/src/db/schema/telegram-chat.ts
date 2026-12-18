import { sql } from "drizzle-orm";
import { pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { organization } from "@/db/schema/organization";
import { team } from "@/db/schema/team";

/** A Telegram group linked to an organization (`teamId` null) or to one of its teams. */
export const telegramChat = pgTable(
  "telegram_chat",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    // Telegram chat ids exceed 2^53 in theory, so they are kept as text.
    chatId: text("chat_id").notNull(),
    title: text("title").notNull(),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    teamId: text("team_id").references(() => team.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (table) => [
    uniqueIndex("telegram_chat_chatId_idx").on(table.chatId),
    uniqueIndex("telegram_chat_teamId_idx").on(table.teamId),
    uniqueIndex("telegram_chat_organization_idx")
      .on(table.organizationId)
      .where(sql`${table.teamId} IS NULL`),
  ]
);
