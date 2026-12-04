import { pgTable, text, timestamp, uuid, index } from "drizzle-orm/pg-core";
import { workspace } from "@/db/schema/workspace";

export const team = pgTable(
  "team",
  {
    id: uuid("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    workspaceId: uuid("workspace_id")
      .notNull()
      .references(() => workspace.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("team_workspaceId_idx").on(table.workspaceId)],
);
