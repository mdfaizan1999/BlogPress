CREATE TABLE `creator_ads` (
	`user_id` text PRIMARY KEY NOT NULL,
	`publisher_id` text NOT NULL,
	`story_slot` text DEFAULT '' NOT NULL,
	`profile_slot` text DEFAULT '' NOT NULL,
	`enabled` integer DEFAULT 0 NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`note` text DEFAULT '' NOT NULL,
	`updated_at` text NOT NULL,
	`reviewed_at` text,
	`reviewed_by` text,
	FOREIGN KEY (`user_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
