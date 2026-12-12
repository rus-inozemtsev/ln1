-- Give every team without statuses the default kanban statuses (new teams get them in POST /workspace/:workspaceId/team).
-- Ids are random UUID-shaped strings so the API's UUID check accepts them; created_at + position keeps board order.
INSERT INTO `status` (`id`, `title`, `team_id`, `created_at`, `updated_at`)
SELECT
  lower(hex(randomblob(4))) || '-' || lower(hex(randomblob(2))) || '-4' || substr(lower(hex(randomblob(2))), 2) || '-a' || substr(lower(hex(randomblob(2))), 2) || '-' || lower(hex(randomblob(6))),
  `s`.`title`,
  `t`.`id`,
  1797058693595 + `s`.`position`,
  1797058693595 + `s`.`position`
FROM `team` `t`
CROSS JOIN (
  SELECT 'Backlog' AS `title`, 0 AS `position`
  UNION ALL SELECT 'Todo', 1
  UNION ALL SELECT 'In Progress', 2
  UNION ALL SELECT 'Done', 3
  UNION ALL SELECT 'Canceled', 4
) `s`
WHERE NOT EXISTS (SELECT 1 FROM `status` WHERE `status`.`team_id` = `t`.`id`);
