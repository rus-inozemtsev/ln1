import { eq } from "drizzle-orm";
import { db } from "@/db";
import { workspace } from "@/db/tables";

/**
 * Idempotent user initialization. Checks each step and does only what is
 * missing. Runs in one transaction that takes the write lock up front so parallel
 * logins cannot duplicate work. Errors are logged, never thrown.
 */
export async function initializeUser(userId: string): Promise<void> {
  try {
    await db.transaction(async (tx) => {
      // Step 1: workspace
      const existing = await tx
        .select({ id: workspace.id })
        .from(workspace)
        .where(eq(workspace.userId, userId))
        .limit(1);
      if (existing.length === 0) {
        await tx.insert(workspace).values({ title: "My workspace", userId });
      }
    }, { behavior: "immediate" });
  } catch (error) {
    console.error(`User initialization failed for user ${userId}:`, error);
  }
}
