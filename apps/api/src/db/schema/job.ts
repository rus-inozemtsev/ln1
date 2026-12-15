import {
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
} from "drizzle-orm/pg-core";

/** Work that must run later and survive restarts; `JobService` runs it once `runAfter` has passed. */
export const job = pgTable(
  "job",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => Bun.randomUUIDv7()),
    /** A key of `JobPayloads`. */
    type: text("type").notNull(),
    payload: jsonb("payload").notNull(),
    runAfter: timestamp("run_after", { withTimezone: true }).notNull(),
    attempts: integer("attempts").notNull().default(0),
  },
  (table) => [index("job_runAfter_idx").on(table.runAfter)]
);
