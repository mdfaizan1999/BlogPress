CREATE TABLE `profile_requests` (
	`id` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`kind` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`message` text NOT NULL,
	`decision_note` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`reviewed_by` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `profile_requests_pending_unique` ON `profile_requests` (`user_id`,`kind`) WHERE status='pending';--> statement-breakpoint
CREATE TABLE `user_blocks` (
	`user_id` text NOT NULL,
	`blocked_id` text NOT NULL,
	`created_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `blocked_id`)
);
--> statement-breakpoint
ALTER TABLE `profiles` ADD `details_json` text DEFAULT '{}' NOT NULL;