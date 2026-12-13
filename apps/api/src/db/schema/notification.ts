import { sqliteTable, text, integer, index } from "drizzle-orm/sqlite-core";
import { user } from "@/db/schema/user";
import { workspace } from "@/db/schema/workspace";
import { team } from "@/db/schema/team";

/** A notice for one user, optionally about a workspace or one of its teams; unread while `readAt` is null. */
export const notification = sqliteTable(
  "notification",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    workspaceId: text("workspace_id").references(() => workspace.id, { onDelete: "cascade" }),
    teamId: text("team_id").references(() => team.id, { onDelete: "cascade" }),
    // The app words it from the type, so it follows the reader's language.
    type: text("type", { enum: ["issue_created", "comment_created"] }).notNull(),
    // What it is about, e.g. the issue title.
    title: text("title").notNull(),
    // App path to open, e.g. `/<workspaceId>/<teamId>/<issueId>#comment-<id>`.
    url: text("url"),
    readAt: integer("read_at", { mode: "timestamp_ms" }),
    createdAt: integer("created_at", { mode: "timestamp_ms" })
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (table) => [index("notification_userId_createdAt_idx").on(table.userId, table.createdAt)],
);
