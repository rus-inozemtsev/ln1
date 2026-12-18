import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { organization } from "@/db/schema/organization";
import { team } from "@/db/schema/team";
import { user } from "@/db/schema/user";

/** A notice for one user, optionally about an organization or one of its teams; unread while `readAt` is null. */
export const notification = pgTable(
  "notification",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    organizationId: text("organization_id").references(() => organization.id, {
      onDelete: "cascade",
    }),
    teamId: text("team_id").references(() => team.id, { onDelete: "cascade" }),
    // The app words it from the type, so it follows the reader's language.
    type: text("type", {
      enum: ["issue_created", "comment_created", "invite_created"],
    }).notNull(),
    // What it is about, e.g. the issue title.
    title: text("title").notNull(),
    // App path to open, e.g. `/<organizationId>/<teamId>/<issueId>#comment-<id>`.
    url: text("url"),
    readAt: timestamp("read_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (table) => [
    index("notification_userId_createdAt_idx").on(
      table.userId,
      table.createdAt
    ),
  ]
);
