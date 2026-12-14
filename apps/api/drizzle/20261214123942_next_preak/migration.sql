ALTER TABLE "invite" ADD COLUMN "token" text;--> statement-breakpoint
UPDATE "invite" SET "token" = replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');--> statement-breakpoint
ALTER TABLE "invite" ALTER COLUMN "token" SET NOT NULL;