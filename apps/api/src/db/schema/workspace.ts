import { pgTable, text, timestamp, uuid, index } from "drizzle-orm/pg-core";
import { user } from "@/db/schema/user";

export const workspace = pgTable(
  "workspace",
  {
    id: uuid("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("workspace_userId_idx").on(table.userId)],
);
