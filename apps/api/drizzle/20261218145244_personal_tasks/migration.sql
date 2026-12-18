ALTER TABLE "task" ADD COLUMN "organization_id" text;--> statement-breakpoint
UPDATE "task" SET "organization_id" = "team"."organization_id" FROM "team" WHERE "team"."id" = "task"."team_id";--> statement-breakpoint
ALTER TABLE "task" ALTER COLUMN "team_id" DROP NOT NULL;--> statement-breakpoint
CREATE INDEX "task_creatorId_idx" ON "task" ("creator_id");--> statement-breakpoint
ALTER TABLE "task" ADD CONSTRAINT "task_organization_id_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization"("id") ON DELETE CASCADE;