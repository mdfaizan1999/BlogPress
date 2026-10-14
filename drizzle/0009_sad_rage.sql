CREATE TABLE `audience_events` (
	`id` text PRIMARY KEY NOT NULL,
	`author_id` text NOT NULL,
	`visitor_id` text NOT NULL,
	`kind` text NOT NULL,
	`target_id` text DEFAULT '' NOT NULL,
	`label` text DEFAULT '' NOT NULL,
	`host` text DEFAULT '' NOT NULL,
	`visit_key` text NOT NULL,
	`created_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `audience_events_visit_key_unique` ON `audience_events` (`visit_key`);--> statement-breakpoint
CREATE INDEX `audience_owner_time` ON `audience_events` (`author_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `import_items` (
	`id` text PRIMARY KEY NOT NULL,
	`source_id` text NOT NULL,
	`external_id` text NOT NULL,
	`post_id` text DEFAULT '' NOT NULL,
	`snapshot_json` text NOT NULL,
	`source_hash` text NOT NULL,
	`applied_hash` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'new' NOT NULL,
	`source_url` text DEFAULT '' NOT NULL,
	`remote_updated_at` text DEFAULT '' NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `import_item_external` ON `import_items` (`source_id`,`external_id`);--> statement-breakpoint
CREATE TABLE `import_sources` (
	`id` text PRIMARY KEY NOT NULL,
	`author_id` text NOT NULL,
	`kind` text NOT NULL,
	`origin` text NOT NULL,
	`label` text NOT NULL,
	`topic` text NOT NULL,
	`verification_token` text DEFAULT '' NOT NULL,
	`verified` integer DEFAULT 0 NOT NULL,
	`auto_sync` integer DEFAULT 0 NOT NULL,
	`cursor` text DEFAULT '' NOT NULL,
	`next_page` integer DEFAULT 1 NOT NULL,
	`last_sync_at` text DEFAULT '' NOT NULL,
	`last_error` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`lease_until` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `import_source_owner_origin` ON `import_sources` (`author_id`,`kind`,`origin`);--> statement-breakpoint
CREATE TABLE `newsletter_campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`author_id` text NOT NULL,
	`subject` text NOT NULL,
	`content` text NOT NULL,
	`post_ids_json` text DEFAULT '[]' NOT NULL,
	`segment` text DEFAULT 'all' NOT NULL,
	`recipients_json` text DEFAULT '[]' NOT NULL,
	`kind` text DEFAULT 'newsletter' NOT NULL,
	`status` text DEFAULT 'draft' NOT NULL,
	`scheduled_at` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`review_note` text DEFAULT '' NOT NULL,
	`queued_at` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `newsletter_settings` (
	`author_id` text PRIMARY KEY NOT NULL,
	`welcome_enabled` integer DEFAULT 0 NOT NULL,
	`welcome_subject` text DEFAULT 'Welcome to my newsletter' NOT NULL,
	`welcome_body` text DEFAULT 'Thanks for subscribing. I look forward to sharing new stories with you.' NOT NULL,
	`digest_enabled` integer DEFAULT 0 NOT NULL,
	`digest_weekday` integer DEFAULT 1 NOT NULL,
	`digest_hour` integer DEFAULT 9 NOT NULL,
	`timezone` text DEFAULT 'Asia/Kolkata' NOT NULL,
	`next_digest_at` text DEFAULT '' NOT NULL,
	`last_digest_at` text DEFAULT '' NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `newsletter_subscriptions` (
	`author_id` text NOT NULL,
	`user_id` text NOT NULL,
	`status` text DEFAULT 'active' NOT NULL,
	`token` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`author_id`, `user_id`)
);
--> statement-breakpoint
CREATE UNIQUE INDEX `newsletter_subscriptions_token_unique` ON `newsletter_subscriptions` (`token`);--> statement-breakpoint
ALTER TABLE `email_queue` ADD `author_id` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `email_queue` ADD `campaign_id` text DEFAULT '' NOT NULL;