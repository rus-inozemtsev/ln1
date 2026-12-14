ALTER TABLE "invite" ADD COLUMN "sent_at" timestamp with time zone;--> statement-breakpoint
UPDATE "invite" SET "sent_at" = "created_at";--> statement-breakpoint
ALTER TABLE "invite" ALTER COLUMN "sent_at" SET NOT NULL;