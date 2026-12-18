import type { SQL } from "drizzle-orm";
import { sql } from "drizzle-orm";
import {
  customType,
  index,
  integer,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";
import { organization } from "@/db/schema/organization";
import { project } from "@/db/schema/project";
import { status } from "@/db/schema/status";
import { team } from "@/db/schema/team";
import { user } from "@/db/schema/user";

const tsvector = customType<{ data: string }>({
  dataType: () => "tsvector",
});

export const task = pgTable(
  "task",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    description: text("description"),
    statusId: text("status_id").references(() => status.id, {
      onDelete: "set null",
    }),
    /** Optional; the project must include the task's team. */
    projectId: text("project_id").references(() => project.id, {
      onDelete: "set null",
    }),
    /** Null for a personal task: then only its creator sees it, and organizationId is optional. */
    teamId: text("team_id").references(() => team.id, { onDelete: "cascade" }),
    /** The team's organization; for a personal task the one picked, if any (deleting it only unpicks it). */
    organizationId: text("organization_id").references(() => organization.id, {
      onDelete: "set null",
    }),
    creatorId: text("creator_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    assigneeId: text("assignee_id").references(() => user.id, {
      onDelete: "set null",
    }),
    /** Markdown, filled when the task is closed: approaches that did not work, and why. */
    deadEnds: text("dead_ends"),
    /** Markdown, filled when the task is closed: what was learned that the next task can use. */
    findings: text("findings"),
    /** Full-text index of the text fields; the russian config stems Latin words as English. */
    searchVector: tsvector("search_vector").generatedAlwaysAs(
      (): SQL =>
        sql`to_tsvector('russian', coalesce(${task.title}, '') || ' ' || coalesce(${task.description}, '') || ' ' || coalesce(${task.deadEnds}, '') || ' ' || coalesce(${task.findings}, ''))`
    ),
    /** Order within the team's board columns; unique across all tasks. */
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
    index("task_teamId_idx").on(table.teamId),
    index("task_creatorId_idx").on(table.creatorId),
    index("task_assigneeId_idx").on(table.assigneeId),
    index("task_statusId_idx").on(table.statusId),
    index("task_projectId_idx").on(table.projectId),
    index("task_searchVector_idx").using("gin", table.searchVector),
  ]
);
