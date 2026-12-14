ALTER TABLE "invite" ADD COLUMN "expires_at" timestamp with time zone;--> statement-breakpoint
UPDATE "invite" SET "expires_at" = "sent_at" + interval '7 days';--> statement-breakpoint
ALTER TABLE "invite" ALTER COLUMN "expires_at" SET NOT NULL;