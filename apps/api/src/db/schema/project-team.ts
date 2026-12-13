import { pgTable, text, index, primaryKey } from "drizzle-orm/pg-core";
import { project } from "@/db/schema/project";
import { team } from "@/db/schema/team";

/** Teams working on a project; a project has one or more. */
export const projectTeam = pgTable(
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
