import { sqliteTable, text, index, primaryKey } from "drizzle-orm/sqlite-core";
import { project } from "@/db/schema/project";
import { team } from "@/db/schema/team";

/** Teams working on a project; a project has one or more. */
export const projectTeam = sqliteTable(
  "project_team",
  {
    projectId: text("project_id")
      .notNull()
      .references(() => project.id, { onDelete: "cascade" }),
    teamId: text("team_id")
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
  },
  (table) => [
    primaryKey({ columns: [table.projectId, table.teamId] }),
    index("project_team_teamId_idx").on(table.teamId),
  ],
);
