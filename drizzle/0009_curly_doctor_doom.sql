CREATE TABLE `support_clicks` (
	`id` text PRIMARY KEY NOT NULL,
	`author_id` text NOT NULL,
	`user_id` text,
	`post_id` text,
	`source` text NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`author_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `support_clicks_author_idx` ON `support_clicks` (`author_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `support_clicks_post_idx` ON `support_clicks` (`post_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `users` ADD `support_url` text;--> statement-breakpoint
ALTER TABLE `users` ADD `support_label` text DEFAULT 'Support my work' NOT NULL;