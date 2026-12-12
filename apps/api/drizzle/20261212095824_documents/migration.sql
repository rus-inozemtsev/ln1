CREATE TABLE `document` (
	`id` text PRIMARY KEY,
	`title` text NOT NULL,
	`content` text,
	`folder_id` text,
	`workspace_id` text,
	`user_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_document_folder_id_folder_id_fk` FOREIGN KEY (`folder_id`) REFERENCES `folder`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_document_workspace_id_workspace_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspace`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_document_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE,
	CONSTRAINT "document_owner_check" CHECK(("workspace_id" IS NULL) <> ("user_id" IS NULL))
);
--> statement-breakpoint
CREATE TABLE `folder` (
	`id` text PRIMARY KEY,
	`title` text NOT NULL,
	`parent_id` text,
	`workspace_id` text,
	`user_id` text,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	CONSTRAINT `fk_folder_parent_id_folder_id_fk` FOREIGN KEY (`parent_id`) REFERENCES `folder`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_folder_workspace_id_workspace_id_fk` FOREIGN KEY (`workspace_id`) REFERENCES `workspace`(`id`) ON DELETE CASCADE,
	CONSTRAINT `fk_folder_user_id_user_id_fk` FOREIGN KEY (`user_id`) REFERENCES `user`(`id`) ON DELETE CASCADE,
	CONSTRAINT "folder_owner_check" CHECK(("workspace_id" IS NULL) <> ("user_id" IS NULL))
);
--> statement-breakpoint
CREATE INDEX `document_folderId_idx` ON `document` (`folder_id`);--> statement-breakpoint
CREATE INDEX `document_workspaceId_idx` ON `document` (`workspace_id`);--> statement-breakpoint
CREATE INDEX `document_userId_idx` ON `document` (`user_id`);--> statement-breakpoint
CREATE INDEX `folder_parentId_idx` ON `folder` (`parent_id`);--> statement-breakpoint
CREATE INDEX `folder_workspaceId_idx` ON `folder` (`workspace_id`);--> statement-breakpoint
CREATE INDEX `folder_userId_idx` ON `folder` (`user_id`);