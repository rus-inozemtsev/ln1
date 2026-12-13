import { sql } from "drizzle-orm";
import { check, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { folder } from "@/db/schema/folder";
import { team } from "@/db/schema/team";
import { user } from "@/db/schema/user";
import { workspace } from "@/db/schema/workspace";

/** A Markdown document; belongs to a workspace (or one of its teams) or, personally, to a user, like its folder. */
export const document = pgTable(
  "document",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    content: text("content"),
    /** Null at the top level. */
    folderId: text("folder_id").references(() => folder.id, {
      onDelete: "cascade",
    }),
    workspaceId: text("workspace_id").references(() => workspace.id, {
      onDelete: "cascade",
    }),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    /** Set for a team's own; then workspaceId is the team's workspace (for its files). */
    teamId: text("team_id").references(() => team.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("document_folderId_idx").on(table.folderId),
    index("document_workspaceId_idx").on(table.workspaceId),
    index("document_userId_idx").on(table.userId),
    index("document_teamId_idx").on(table.teamId),
    check(
      "document_owner_check",
      sql`(${table.workspaceId} IS NULL) <> (${table.userId} IS NULL)`
    ),
  ]
);
