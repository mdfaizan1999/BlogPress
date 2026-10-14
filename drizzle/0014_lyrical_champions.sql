CREATE TABLE `comment_preferences` (
	`user_id` text PRIMARY KEY NOT NULL,
	`replies` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `correction_notes` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`author_id` text NOT NULL,
	`revision` text NOT NULL,
	`note` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`review_note` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`published_at` text DEFAULT '' NOT NULL,
	`reviewed_by` text,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`author_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `correction_story` ON `correction_notes` (`post_id`,`status`,`created_at`);--> statement-breakpoint
CREATE TABLE `creator_options` (
	`user_id` text PRIMARY KEY NOT NULL,
	`rss_enabled` integer DEFAULT 1 NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `reading_list_items` (
	`list_id` text NOT NULL,
	`post_id` text NOT NULL,
	`added_at` text NOT NULL,
	PRIMARY KEY(`list_id`, `post_id`),
	FOREIGN KEY (`list_id`) REFERENCES `reading_lists`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `reading_lists` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`visibility` text DEFAULT 'private' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `reading_list_owner` ON `reading_lists` (`user_id`,`updated_at`);--> statement-breakpoint
ALTER TABLE `comments` ADD `parent_id` text REFERENCES comments(id) ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE `comments` ADD `pinned` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `comment_one_pin` ON `comments` (`post_id`) WHERE pinned=1;--> statement-breakpoint
CREATE INDEX `comment_story_time` ON `comments` (`post_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `notifications` ADD `comment_id` text REFERENCES comments(id) ON DELETE CASCADE;