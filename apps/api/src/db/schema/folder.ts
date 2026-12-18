import { sql } from "drizzle-orm";
import type { AnyPgColumn } from "drizzle-orm/pg-core";
import { check, index, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { organization } from "@/db/schema/organization";
import { team } from "@/db/schema/team";
import { user } from "@/db/schema/user";

/** A folder of documents; belongs to an organization (or one of its teams) or, personally, to a user. */
export const folder = pgTable(
  "folder",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    title: text("title").notNull(),
    /** Null for a top-level folder; a parent in the same organization or of the same user. */
    parentId: text("parent_id").references((): AnyPgColumn => folder.id, {
      onDelete: "cascade",
    }),
    organizationId: text("organization_id").references(() => organization.id, {
      onDelete: "cascade",
    }),
    userId: text("user_id").references(() => user.id, { onDelete: "cascade" }),
    /** Set for a team's own; then organizationId is the team's organization (for its files). */
    teamId: text("team_id").references(() => team.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .$defaultFn(() => new Date())
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index("folder_parentId_idx").on(table.parentId),
    index("folder_organizationId_idx").on(table.organizationId),
    index("folder_userId_idx").on(table.userId),
    index("folder_teamId_idx").on(table.teamId),
    check(
      "folder_owner_check",
      sql`(${table.organizationId} IS NULL) <> (${table.userId} IS NULL)`
    ),
  ]
);
