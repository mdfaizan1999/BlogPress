ALTER TABLE `users` ADD `website_url` text;--> statement-breakpoint
ALTER TABLE `users` ADD `x_url` text;--> statement-breakpoint
ALTER TABLE `users` ADD `linkedin_url` text;--> statement-breakpoint
ALTER TABLE `users` ADD `preferred_language` text DEFAULT 'en' NOT NULL;--> statement-breakpoint
ALTER TABLE `users` ADD `onboarding_complete` integer DEFAULT false NOT NULL;