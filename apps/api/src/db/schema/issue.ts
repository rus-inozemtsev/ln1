import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { project } from "@/db/schema/project";
import { status } from "@/db/schema/status";
import { team } from "@/db/schema/team";
import { user } from "@/db/schema/user";

export const issue = pgTable(
  "issue",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    description: text("description"),
    statusId: text("status_id").references(() => status.id, {
      onDelete: "set null",
    }),
    /** Optional; the project must include the issue's team. */
    projectId: text("project_id").references(() => project.id, {
      onDelete: "set null",
    }),
    teamId: text("team_id")
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
    creatorId: text("creator_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    assigneeId: text("assignee_id").references(() => user.id, {
      onDelete: "set null",
    }),
    /** Order within the team's board columns; unique across all issues. */
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("issue_teamId_idx").on(table.teamId),
    index("issue_assigneeId_idx").on(table.assigneeId),
    index("issue_statusId_idx").on(table.statusId),
    index("issue_projectId_idx").on(table.projectId),
  ]
);
