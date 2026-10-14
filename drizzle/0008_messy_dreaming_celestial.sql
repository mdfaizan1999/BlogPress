CREATE TABLE `post_revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`author_id` text NOT NULL,
	`snapshot_json` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `publication_jobs` (
	`post_id` text NOT NULL,
	`revision` text NOT NULL,
	`processed_at` text DEFAULT '' NOT NULL,
	PRIMARY KEY(`post_id`, `revision`)
);
--> statement-breakpoint
CREATE TABLE `story_autosaves` (
	`user_id` text NOT NULL,
	`story_key` text NOT NULL,
	`snapshot_json` text NOT NULL,
	`version` integer NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `story_key`)
);
--> statement-breakpoint
CREATE TABLE `topic_follows` (
	`user_id` text NOT NULL,
	`topic_key` text NOT NULL,
	`label` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `topic_key`)
);
--> statement-breakpoint
ALTER TABLE `posts` ADD `tags_json` text DEFAULT '[]' NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `scheduled_at` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `schedule_timezone` text DEFAULT 'Asia/Kolkata' NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `published_at` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `reactions` ADD `created_at` text DEFAULT '' NOT NULL;
--> statement-breakpoint
UPDATE posts SET published_at=created_at WHERE status='published';
