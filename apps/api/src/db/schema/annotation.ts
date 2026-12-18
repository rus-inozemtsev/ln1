import { index, jsonb, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { organization } from "@/db/schema/organization";

/** Shapes drawn over an uploaded image; the image itself is never changed. Linked from Markdown as the image URL's `#annotation=<id>`. */
export const annotation = pgTable(
  "annotation",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    organizationId: text("organization_id")
      .notNull()
      .references(() => organization.id, { onDelete: "cascade" }),
    /** The upload it is drawn over, `<organizationId>/<fileId>` in storage. */
    fileId: text("file_id").notNull(),
    data: jsonb("data").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index("annotation_organizationId_idx").on(table.organizationId)]
);
