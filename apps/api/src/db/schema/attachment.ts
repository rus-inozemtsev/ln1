import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { task } from "@/db/schema/task";
import { user } from "@/db/schema/user";

/** A file attached to a task. The id is also its storage key, `<organizationId>/<id>`. */
export const attachment = pgTable(
  "attachment",
  {
    id: text("id").primaryKey(),
    taskId: text("task_id")
      .notNull()
      .references(() => task.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    size: integer("size").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (table) => [index("attachment_taskId_idx").on(table.taskId)]
);
