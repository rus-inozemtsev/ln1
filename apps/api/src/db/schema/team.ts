import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { workspace } from "@/db/schema/workspace";

export const team = sqliteTable(
  "team",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    description: text("description"),
    workspaceId: text("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .$defaultFn(() => new Date())
      .notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("team_workspaceId_idx").on(table.workspaceId)],
);
