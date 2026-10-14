CREATE TABLE `analytics_events` (
	`id` text PRIMARY KEY NOT NULL,
	`post_id` text NOT NULL,
	`author_id` text NOT NULL,
	`visitor_id` text NOT NULL,
	`visit_key` text NOT NULL,
	`source` text NOT NULL,
	`seconds` integer DEFAULT 0 NOT NULL,
	`max_scroll` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `analytics_events_visit_key_unique` ON `analytics_events` (`visit_key`);--> statement-breakpoint
CREATE TABLE `email_queue` (
	`id` text PRIMARY KEY NOT NULL,
	`event_key` text NOT NULL,
	`user_id` text NOT NULL,
	`post_id` text NOT NULL,
	`kind` text NOT NULL,
	`subject` text NOT NULL,
	`message` text NOT NULL,
	`status` text DEFAULT 'queued' NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`provider_id` text,
	`error` text DEFAULT '' NOT NULL,
	`locked_at` text,
	`created_at` text NOT NULL,
	`sent_at` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `email_queue_event_key_unique` ON `email_queue` (`event_key`);--> statement-breakpoint
CREATE TABLE `notification_preferences` (
	`user_id` text PRIMARY KEY NOT NULL,
	`stories` integer DEFAULT 0 NOT NULL,
	`editorial` integer DEFAULT 0 NOT NULL,
	`unsubscribe_token` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `notification_preferences_unsubscribe_token_unique` ON `notification_preferences` (`unsubscribe_token`);--> statement-breakpoint
CREATE TABLE `post_seo` (
	`post_id` text PRIMARY KEY NOT NULL,
	`slug` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`social_image` text DEFAULT '' NOT NULL,
	`no_index` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `post_seo_slug_unique` ON `post_seo` (`slug`);--> statement-breakpoint
ALTER TABLE `posts` ADD `content_format` text DEFAULT 'plain' NOT NULL;