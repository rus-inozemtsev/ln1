import { inArray, lte } from "drizzle-orm";
import { db } from "@/db";
import { job } from "@/db/tables";
import { FileService } from "@/modules/file/service";

/** Each job type and its payload. Add a type here and its handler below. */
interface JobPayloads {
  "delete-unlinked-file": { organizationId: string; fileId: string };
}
type JobType = keyof JobPayloads;

const handlers: {
  [K in JobType]: (payload: JobPayloads[K]) => Promise<unknown>;
} = {
  "delete-unlinked-file": ({ organizationId, fileId }) =>
    FileService.deleteIfUnlinked(organizationId, fileId),
};

const MAX_ATTEMPTS = 5;
const RETRY_MS = 10 * 60 * 1000;
const BATCH = 50;

async function run(row: typeof job.$inferSelect, now: Date) {
  const handler = handlers[row.type as JobType] as
    | ((payload: unknown) => Promise<unknown>)
    | undefined;
  try {
    if (!handler) {
      throw new Error(`unknown job type ${row.type}`);
    }
    await handler(row.payload);
  } catch (err) {
    console.error(`job ${row.type} ${row.id} failed`, err);
    if (row.attempts + 1 < MAX_ATTEMPTS) {
      await db.insert(job).values({
        ...row,
        attempts: row.attempts + 1,
        runAfter: new Date(now.getTime() + RETRY_MS),
      });
    }
  }
}

/** A small queue in Postgres for work that runs later: only for what must outlive a restart, not for work a request can do itself. */
export abstract class JobService {
  static async enqueue<K extends JobType>(
    type: K,
    payloads: JobPayloads[K][],
    runAfter: Date
  ) {
    if (payloads.length > 0) {
      await db
        .insert(job)
        .values(payloads.map((payload) => ({ type, payload, runAfter })));
    }
  }

  /** Runs the due jobs; a failed one is retried later, up to `MAX_ATTEMPTS` times. */
  static async runDue(now = new Date()) {
    // Deleting while selecting claims the rows, so two runs never take the same job.
    // shortcut: a job claimed when the process dies is lost; fine while every job only frees space, add a lease if one must not be lost.
    const due = await db
      .delete(job)
      .where(
        inArray(
          job.id,
          db
            .select({ id: job.id })
            .from(job)
            .where(lte(job.runAfter, now))
            .limit(BATCH)
            .for("update", { skipLocked: true })
        )
      )
      .returning();
    await Promise.all(due.map((row) => run(row, now)));
    return due.length;
  }
}
