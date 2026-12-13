ALTER TABLE `document` ADD `team_id` text REFERENCES team(id) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE `folder` ADD `team_id` text REFERENCES team(id) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE `team` ADD `description` text;--> statement-breakpoint
CREATE INDEX `document_teamId_idx` ON `document` (`team_id`);--> statement-breakpoint
CREATE INDEX `folder_teamId_idx` ON `folder` (`team_id`);