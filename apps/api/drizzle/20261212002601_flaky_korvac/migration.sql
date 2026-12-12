CREATE TABLE `workspace_membership` (
	`id` text PRIMARY KEY,
	`workspace_id` text NOT NULL,
	`user_id` text NOT NULL,
	`role` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_workspace_membership_workspace_id_workspace_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspace`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_workspace_membership_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE UNIQUE INDEX `workspace_membership_workspaceId_userId_idx` ON `workspace_membership` (`workspace_id`,`user_id`);--> statement-breakpoint
CREATE INDEX `workspace_membership_userId_idx` ON `workspace_membership` (`user_id`);--> statement-breakpoint
INSERT INTO `workspace_membership` (`id`, `workspace_id`, `user_id`, `role`, `created_at`, `updated_at`) SELECT lower(hex(randomblob(16))), `id`, `user_id`, 'owner', `created_at`, `updated_at` FROM `workspace`;