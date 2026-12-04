import { eq } from "drizzle-orm";
import { db } from "@/db";
import { user, workspace } from "@/db/tables";

/**
 * Idempotent user initialization. Checks each step and does only what is
 * missing. Runs in one transaction holding a lock on the user row so parallel
 * logins cannot duplicate work. Errors are logged, never thrown.
 */
export async function initializeUser(userId: string): Promise<void> {
  try {
    await db.transaction(async (tx) => {
      await tx
        .select({ id: user.id })
        .from(user)
        .where(eq(user.id, userId))
        .for("update");

      // Step 1: workspace
      const existing = await tx
        .select({ id: workspace.id })
        .from(workspace)
        .where(eq(workspace.userId, userId))
        .limit(1);
      if (existing.length === 0) {
        await tx.insert(workspace).values({ title: "My workspace", userId });
      }
    });
  } catch (error) {
    console.error(`User initialization failed for user ${userId}:`, error);
  }
}
