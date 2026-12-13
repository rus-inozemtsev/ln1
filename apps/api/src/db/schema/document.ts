import { sql } from "drizzle-orm";
import { sqliteTable, text, integer, index, check } from "drizzle-orm/sqlite-core";
import { folder } from "@/db/schema/folder";
import { team } from "@/db/schema/team";
import { workspace } from "@/db/schema/workspace";
import { user } from "@/db/schema/user";

/** A Markdown document; belongs to a workspace (or one of its teams) or, personally, to a user, like its folder. */
export const document = sqliteTable(
  "document",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    content: text("content"),
    /** Null at the top level. */
    folderId: text("folder_id").references(() => folder.id, { onDelete: "cascade" }),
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
    index("document_folderId_idx").on(table.folderId),
    index("document_workspaceId_idx").on(table.workspaceId),
    index("document_userId_idx").on(table.userId),
    index("document_teamId_idx").on(table.teamId),
    check("document_owner_check", sql`(${table.workspaceId} IS NULL) <> (${table.userId} IS NULL)`),
  ],
);
