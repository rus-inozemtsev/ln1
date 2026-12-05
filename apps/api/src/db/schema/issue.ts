import { pgTable, text, timestamp, uuid, index } from "drizzle-orm/pg-core";
import { team } from "@/db/schema/team";
import { user } from "@/db/schema/user";
import { status } from "@/db/schema/status";

export const issue = pgTable(
  "issue",
  {
    id: uuid("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    description: text("description"),
    statusId: uuid("status_id").references(() => status.id, {
      onDelete: "set null",
    }),
    teamId: uuid("team_id")
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
    creatorId: text("creator_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    assigneeId: text("assignee_id").references(() => user.id, {
      onDelete: "set null",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("issue_teamId_idx").on(table.teamId),
    index("issue_assigneeId_idx").on(table.assigneeId),
    index("issue_statusId_idx").on(table.statusId),
  ],
);
