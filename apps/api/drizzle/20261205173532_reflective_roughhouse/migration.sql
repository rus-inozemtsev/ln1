CREATE TABLE "status" (
	"id" uuid PRIMARY KEY,
	"title" text NOT NULL,
	"team_id" uuid NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "issue" ADD COLUMN "status_id" uuid;--> statement-breakpoint
ALTER TABLE "issue" DROP COLUMN "status";--> statement-breakpoint
CREATE INDEX "issue_statusId_idx" ON "issue" ("status_id");--> statement-breakpoint
CREATE INDEX "status_teamId_idx" ON "status" ("team_id");--> statement-breakpoint
ALTER TABLE "issue" ADD CONSTRAINT "issue_status_id_status_id_fkey" FOREIGN KEY ("status_id") REFERENCES "status"("id") ON DELETE SET NULL;--> statement-breakpoint
ALTER TABLE "status" ADD CONSTRAINT "status_team_id_team_id_fkey" FOREIGN KEY ("team_id") REFERENCES "team"("id") ON DELETE CASCADE;