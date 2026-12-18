ALTER TABLE "issue" RENAME TO "task";--> statement-breakpoint
ALTER TABLE "attachment" RENAME COLUMN "issue_id" TO "task_id";--> statement-breakpoint
ALTER TABLE "comment" RENAME COLUMN "issue_id" TO "task_id";--> statement-breakpoint
ALTER INDEX "attachment_issueId_idx" RENAME TO "attachment_taskId_idx";--> statement-breakpoint
ALTER INDEX "comment_issueId_idx" RENAME TO "comment_taskId_idx";--> statement-breakpoint
ALTER INDEX "issue_teamId_idx" RENAME TO "task_teamId_idx";--> statement-breakpoint
ALTER INDEX "issue_assigneeId_idx" RENAME TO "task_assigneeId_idx";--> statement-breakpoint
ALTER INDEX "issue_statusId_idx" RENAME TO "task_statusId_idx";--> statement-breakpoint
ALTER INDEX "issue_projectId_idx" RENAME TO "task_projectId_idx";--> statement-breakpoint
-- Keys (primary, foreign, not null) keep the old table's name; rename every one still named after issue.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT conrelid::regclass AS tbl, conname
    FROM pg_constraint
    WHERE connamespace = 'public'::regnamespace AND conname LIKE '%issue%'
  LOOP
    EXECUTE format('ALTER TABLE %s RENAME CONSTRAINT %I TO %I', r.tbl, r.conname, replace(r.conname, 'issue', 'task'));
  END LOOP;
END $$;--> statement-breakpoint
UPDATE "notification" SET "type" = 'task_created' WHERE "type" = 'issue_created';
