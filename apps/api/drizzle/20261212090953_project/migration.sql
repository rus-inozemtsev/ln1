CREATE TABLE `project_team` (
	`project_id` text NOT NULL,
	`team_id` text NOT NULL,
	CONSTRAINT `project_team_pk` PRIMARY KEY(`project_id`, `team_id`),
	CONSTRAINT `fk_project_team_project_id_project_id_fk` FOREIGN KEY (`project_id`) REFERENCES `project`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_project_team_team_id_team_id_fk` FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE TABLE `project` (
	`id` text PRIMARY KEY,
	`title` text NOT NULL,
	`workspace_id` text NOT NULL,
	`lead_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_project_workspace_id_workspace_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspace`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_project_lead_id_user_id_fk` FOREIGN KEY (`lead_id`) REFERENCES `user`(`id`) ON DELETE SET NULL
);
--> statement-breakpoint
ALTER TABLE `issue` ADD `project_id` text REFERENCES project(id) ON DELETE SET NULL;--> statement-breakpoint
CREATE INDEX `issue_projectId_idx` ON `issue` (`project_id`);--> statement-breakpoint
CREATE INDEX `project_team_teamId_idx` ON `project_team` (`team_id`);--> statement-breakpoint
CREATE INDEX `project_workspaceId_idx` ON `project` (`workspace_id`);