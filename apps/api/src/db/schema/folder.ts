import { sql } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  index,
  check,
  type AnySQLiteColumn,
} from "drizzle-orm/sqlite-core";
import { team } from "@/db/schema/team";
import { workspace } from "@/db/schema/workspace";
import { user } from "@/db/schema/user";

/** A folder of documents; belongs to a workspace (or one of its teams) or, personally, to a user. */
export const folder = sqliteTable(
  "folder",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    /** Null for a top-level folder; a parent in the same workspace or of the same user. */
    parentId: text("parent_id").references((): AnySQLiteColumn => folder.id, {
      onDelete: "cascade",
    }),
    workspaceId: text("workspace_id").references(() => workspace.id, { onDelete: "cascade" }),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    /** Set for a team's own; then workspaceId is the team's workspace (for its files). */
    teamId: text("team_id").references(() => team.id, { onDelete: "cascade" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .$defaultFn(() => new Date())
      .notNull(),
    updatedAt: integer("updated_at", { mode: "timestamp_ms" })
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("folder_parentId_idx").on(table.parentId),
    index("folder_workspaceId_idx").on(table.workspaceId),
    index("folder_userId_idx").on(table.userId),
    index("folder_teamId_idx").on(table.teamId),
    check("folder_owner_check", sql`(${table.workspaceId} IS NULL) <> (${table.userId} IS NULL)`),
  ],
);
