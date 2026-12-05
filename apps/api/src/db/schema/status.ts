import { pgTable, text, timestamp, uuid, index } from "drizzle-orm/pg-core";
import { team } from "@/db/schema/team";

export const status = pgTable(
  "status",
  {
    id: uuid("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    teamId: uuid("team_id")
      .notNull()
      .references(() => team.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at")
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("status_teamId_idx").on(table.teamId)],
);
