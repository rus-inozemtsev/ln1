ALTER TABLE `issue` ADD `position` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Keep the current order (created_at, id) as the starting position, unique across all issues.
UPDATE `issue` SET `position` = (
  SELECT count(*) FROM `issue` `i`
  WHERE `i`.`created_at` < `issue`.`created_at` OR (`i`.`created_at` = `issue`.`created_at` AND `i`.`id` < `issue`.`id`)
);
