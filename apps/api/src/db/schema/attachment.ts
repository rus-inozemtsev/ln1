import { index, integer, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { issue } from "@/db/schema/issue";
import { user } from "@/db/schema/user";

/** A file attached to an issue. The id is also its storage key, `<organizationId>/<id>`. */
export const attachment = pgTable(
  "attachment",
  {
    id: text("id").primaryKey(),
    issueId: text("issue_id")
      .notNull()
      .references(() => issue.id, { onDelete: "cascade" }),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    name: text("name").notNull(),
    size: integer("size").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
  },
  (table) => [index("attachment_issueId_idx").on(table.issueId)]
);
