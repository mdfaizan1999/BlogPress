CREATE TABLE `social_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`author_id` text NOT NULL,
	`provider` text NOT NULL,
	`remote_id` text NOT NULL,
	`name` text NOT NULL,
	`secret` text NOT NULL,
	`status` text DEFAULT 'connected' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `social_account_identity` ON `social_accounts` (`author_id`,`provider`,`remote_id`);--> statement-breakpoint
CREATE TABLE `social_clicks` (
	`id` text PRIMARY KEY NOT NULL,
	`job_id` text NOT NULL,
	`author_id` text NOT NULL,
	`provider` text NOT NULL,
	`visitor_id` text NOT NULL,
	`visit_key` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `social_clicks_visit_key_unique` ON `social_clicks` (`visit_key`);--> statement-breakpoint
CREATE TABLE `social_jobs` (
	`id` text PRIMARY KEY NOT NULL,
	`author_id` text NOT NULL,
	`account_id` text NOT NULL,
	`post_id` text NOT NULL,
	`provider` text NOT NULL,
	`caption` text NOT NULL,
	`image` text DEFAULT '' NOT NULL,
	`destination` text NOT NULL,
	`status` text NOT NULL,
	`scheduled_at` text NOT NULL,
	`remote_id` text DEFAULT '' NOT NULL,
	`error` text DEFAULT '' NOT NULL,
	`review_note` text DEFAULT '' NOT NULL,
	`lease_until` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`sent_at` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `social_story_account_once` ON `social_jobs` (`account_id`,`post_id`);--> statement-breakpoint
CREATE INDEX `social_due` ON `social_jobs` (`status`,`scheduled_at`);--> statement-breakpoint
CREATE TABLE `social_oauth` (
	`id` text PRIMARY KEY NOT NULL,
	`author_id` text NOT NULL,
	`provider` text NOT NULL,
	`secret` text NOT NULL,
	`expires_at` text NOT NULL
);
