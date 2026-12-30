ALTER TABLE `lists` ADD `color` text DEFAULT 'tag-1' NOT NULL;
--> statement-breakpoint
-- Backfill existing projects in sidebar order so each keeps the colour it showed before.
WITH ordered AS (
	SELECT id, (ROW_NUMBER() OVER (ORDER BY position, created_at, id) - 1) % 6 + 1 AS slot
	FROM lists
)
UPDATE lists SET color = 'tag-' || (SELECT slot FROM ordered WHERE ordered.id = lists.id);