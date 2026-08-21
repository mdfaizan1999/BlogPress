ALTER TABLE `posts` ADD `tags` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `posts` ADD `tag_slugs` text DEFAULT '' NOT NULL;