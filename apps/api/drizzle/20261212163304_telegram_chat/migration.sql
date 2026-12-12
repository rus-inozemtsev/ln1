CREATE TABLE `telegram_chat` (
	`id` text PRIMARY KEY,
	`chat_id` text NOT NULL,
	`title` text NOT NULL,
	`workspace_id` text NOT NULL,
	`team_id` text,
	`created_at` integer NOT NULL,
	CONSTRAINT `fk_telegram_chat_workspace_id_workspace_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspace`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_telegram_chat_team_id_team_id_fk` FOREIGN KEY (`team_id`) REFERENCES `team`(`id`) ON DELETE CASCADE
);
--> statement-breakpoint
CREATE UNIQUE INDEX `telegram_chat_chatId_idx` ON `telegram_chat` (`chat_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `telegram_chat_teamId_idx` ON `telegram_chat` (`team_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `telegram_chat_workspace_idx` ON `telegram_chat` (`workspace_id`) WHERE "telegram_chat"."team_id" IS NULL;