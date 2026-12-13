import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { issue } from "@/db/schema/issue";
import { user } from "@/db/schema/user";

export const comment = sqliteTable(
  "comment",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    body: text("body").notNull(),
    issueId: text("issue_id")
      .notNull()
      .references(() => issue.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .$defaultFn(() => new Date())
      .notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("comment_issueId_idx").on(table.issueId)],
);
