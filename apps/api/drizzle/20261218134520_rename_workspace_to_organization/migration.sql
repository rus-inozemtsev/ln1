ALTER TABLE "workspace_membership" RENAME TO "organization_membership";--> statement-breakpoint
ALTER TABLE "workspace" RENAME TO "organization";--> statement-breakpoint
ALTER TABLE "annotation" RENAME COLUMN "workspace_id" TO "organization_id";--> statement-breakpoint
ALTER TABLE "document" RENAME COLUMN "workspace_id" TO "organization_id";--> statement-breakpoint
ALTER TABLE "folder" RENAME COLUMN "workspace_id" TO "organization_id";--> statement-breakpoint
ALTER TABLE "invite" RENAME COLUMN "workspace_id" TO "organization_id";--> statement-breakpoint
ALTER TABLE "notification" RENAME COLUMN "workspace_id" TO "organization_id";--> statement-breakpoint
ALTER TABLE "organization_membership" RENAME COLUMN "workspace_id" TO "organization_id";--> statement-breakpoint
ALTER TABLE "project" RENAME COLUMN "workspace_id" TO "organization_id";--> statement-breakpoint
ALTER TABLE "team" RENAME COLUMN "workspace_id" TO "organization_id";--> statement-breakpoint
ALTER TABLE "telegram_chat" RENAME COLUMN "workspace_id" TO "organization_id";--> statement-breakpoint
ALTER INDEX "annotation_workspaceId_idx" RENAME TO "annotation_organizationId_idx";--> statement-breakpoint
ALTER INDEX "document_workspaceId_idx" RENAME TO "document_organizationId_idx";--> statement-breakpoint
ALTER INDEX "folder_workspaceId_idx" RENAME TO "folder_organizationId_idx";--> statement-breakpoint
ALTER INDEX "invite_workspaceId_email_idx" RENAME TO "invite_organizationId_email_idx";--> statement-breakpoint
ALTER INDEX "workspace_membership_workspaceId_userId_idx" RENAME TO "organization_membership_organizationId_userId_idx";--> statement-breakpoint
ALTER INDEX "workspace_membership_userId_idx" RENAME TO "organization_membership_userId_idx";--> statement-breakpoint
ALTER INDEX "workspace_userId_idx" RENAME TO "organization_userId_idx";--> statement-breakpoint
ALTER INDEX "project_workspaceId_idx" RENAME TO "project_organizationId_idx";--> statement-breakpoint
ALTER INDEX "team_workspaceId_idx" RENAME TO "team_organizationId_idx";--> statement-breakpoint
ALTER INDEX "telegram_chat_workspace_idx" RENAME TO "telegram_chat_organization_idx";--> statement-breakpoint
ALTER TABLE "document" DROP CONSTRAINT "document_owner_check", ADD CONSTRAINT "document_owner_check" CHECK (("organization_id" IS NULL) <> ("user_id" IS NULL));--> statement-breakpoint
ALTER TABLE "folder" DROP CONSTRAINT "folder_owner_check", ADD CONSTRAINT "folder_owner_check" CHECK (("organization_id" IS NULL) <> ("user_id" IS NULL));--> statement-breakpoint
ALTER TABLE "organization" RENAME CONSTRAINT "workspace_pkey" TO "organization_pkey";--> statement-breakpoint
ALTER TABLE "organization" RENAME CONSTRAINT "workspace_user_id_user_id_fkey" TO "organization_user_id_user_id_fkey";--> statement-breakpoint
ALTER TABLE "organization_membership" RENAME CONSTRAINT "workspace_membership_pkey" TO "organization_membership_pkey";--> statement-breakpoint
ALTER TABLE "organization_membership" RENAME CONSTRAINT "workspace_membership_user_id_user_id_fkey" TO "organization_membership_user_id_user_id_fkey";--> statement-breakpoint
ALTER TABLE "organization_membership" RENAME CONSTRAINT "workspace_membership_workspace_id_workspace_id_fkey" TO "organization_membership_organization_id_organization_id_fkey";--> statement-breakpoint
ALTER TABLE "annotation" RENAME CONSTRAINT "annotation_workspace_id_workspace_id_fkey" TO "annotation_organization_id_organization_id_fkey";--> statement-breakpoint
ALTER TABLE "document" RENAME CONSTRAINT "document_workspace_id_workspace_id_fkey" TO "document_organization_id_organization_id_fkey";--> statement-breakpoint
ALTER TABLE "folder" RENAME CONSTRAINT "folder_workspace_id_workspace_id_fkey" TO "folder_organization_id_organization_id_fkey";--> statement-breakpoint
ALTER TABLE "invite" RENAME CONSTRAINT "invite_workspace_id_workspace_id_fkey" TO "invite_organization_id_organization_id_fkey";--> statement-breakpoint
ALTER TABLE "notification" RENAME CONSTRAINT "notification_workspace_id_workspace_id_fkey" TO "notification_organization_id_organization_id_fkey";--> statement-breakpoint
ALTER TABLE "project" RENAME CONSTRAINT "project_workspace_id_workspace_id_fkey" TO "project_organization_id_organization_id_fkey";--> statement-breakpoint
ALTER TABLE "team" RENAME CONSTRAINT "team_workspace_id_workspace_id_fkey" TO "team_organization_id_organization_id_fkey";--> statement-breakpoint
ALTER TABLE "telegram_chat" RENAME CONSTRAINT "telegram_chat_workspace_id_workspace_id_fkey" TO "telegram_chat_organization_id_organization_id_fkey";--> statement-breakpoint
-- Postgres 18+ names NOT NULL constraints after the table and column; rename any still named after workspace.
DO $$
DECLARE r record;
BEGIN
  FOR r IN
    SELECT conrelid::regclass AS tbl, conname
    FROM pg_constraint
    WHERE connamespace = 'public'::regnamespace AND contype = 'n' AND conname LIKE '%workspace%'
  LOOP
    EXECUTE format('ALTER TABLE %s RENAME CONSTRAINT %I TO %I', r.tbl, r.conname, replace(r.conname, 'workspace', 'organization'));
  END LOOP;
END $$;--> statement-breakpoint
-- Pending jobs keep their payload as JSON: move the key the job handlers now read.
UPDATE "job" SET "payload" = ("payload" - 'workspaceId') || jsonb_build_object('organizationId', "payload"->'workspaceId') WHERE "payload" ? 'workspaceId';
