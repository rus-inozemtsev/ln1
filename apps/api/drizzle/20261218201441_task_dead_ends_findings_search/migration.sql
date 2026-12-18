ALTER TABLE "task" ADD COLUMN "dead_ends" text;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "findings" text;--> statement-breakpoint
ALTER TABLE "task" ADD COLUMN "search_vector" tsvector GENERATED ALWAYS AS (to_tsvector('russian', coalesce("task"."title", '') || ' ' || coalesce("task"."description", '') || ' ' || coalesce("task"."dead_ends", '') || ' ' || coalesce("task"."findings", ''))) STORED;--> statement-breakpoint
CREATE INDEX "task_searchVector_idx" ON "task" USING gin ("search_vector");