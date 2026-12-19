import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { team } from "@/db/schema/team";

export const status = pgTable(
  "status",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    /** A preset from `statusColors`. */
    color: text("color").notNull().default("gray-500"),
    teamId: text("team_id")
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
    /** Board order within the team, 0-based. */
    position: integer("position").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("status_teamId_idx").on(table.teamId)]
);
