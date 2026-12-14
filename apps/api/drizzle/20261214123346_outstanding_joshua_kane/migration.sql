DROP INDEX "invite_workspaceId_userId_idx";--> statement-breakpoint
ALTER TABLE "invite" ADD COLUMN "email" text;--> statement-breakpoint
UPDATE "invite" SET "email" = "user"."email" FROM "user" WHERE "user"."id" = "invite"."user_id";--> statement-breakpoint
ALTER TABLE "invite" ALTER COLUMN "email" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "invite" ALTER COLUMN "user_id" DROP NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "invite_workspaceId_email_idx" ON "invite" ("workspace_id","email");--> statement-breakpoint
CREATE INDEX "invite_userId_idx" ON "invite" ("user_id");