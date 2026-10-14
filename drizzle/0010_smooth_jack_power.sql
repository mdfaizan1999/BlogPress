ALTER TABLE `posts` ADD `redirect_enabled` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `redirect_url` text DEFAULT '' NOT NULL;