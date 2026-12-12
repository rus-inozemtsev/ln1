ALTER TABLE `status` ADD `position` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Keep the current order (created_at, id) as the starting position.
UPDATE `status` SET `position` = (
  SELECT count(*) FROM `status` `s`
  WHERE `s`.`team_id` = `status`.`team_id`
    AND (`s`.`created_at` < `status`.`created_at` OR (`s`.`created_at` = `status`.`created_at` AND `s`.`id` < `status`.`id`))
);
