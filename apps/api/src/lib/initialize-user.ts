import { eq } from "drizzle-orm";
import { db } from "@/db";
import { workspace, workspaceMembership } from "@/db/tables";

/**
 * Idempotent user initialization. Checks each step and does only what is
 * missing. Runs in one transaction that takes the write lock up front so parallel
 * logins cannot duplicate work. Errors are logged, never thrown.
 */
export async function initializeUser(userId: string): Promise<void> {
  try {
    await db.transaction(async (tx) => {
      // Step 1: a workspace the user is a member of, owned by them.
      const existing = await tx
        .select({ id: workspaceMembership.id })
        .from(workspaceMembership)
        .where(eq(workspaceMembership.userId, userId))
        .limit(1);
      if (existing.length === 0) {
        const [created] = await tx
          .insert(workspace)
          .values({ title: "My workspace", userId })
          .returning({ id: workspace.id });
        await tx
          .insert(workspaceMembership)
          .values({ workspaceId: created!.id, userId, role: "owner" });
      }
    }, { behavior: "immediate" });
  } catch (error) {
    console.error(`User initialization failed for user ${userId}:`, error);
  }
}
