CREATE TABLE `adsense_connections` (
	`user_id` text PRIMARY KEY NOT NULL,
	`encrypted_refresh_token` text NOT NULL,
	`granted_scope` text DEFAULT 'https://www.googleapis.com/auth/adsense.readonly' NOT NULL,
	`account_name` text NOT NULL,
	`account_display_name` text NOT NULL,
	`account_state` text NOT NULL,
	`ad_client_name` text,
	`ad_client_state` text,
	`selected_ad_unit_name` text,
	`selected_ad_unit_display_name` text,
	`automatic_insertion` integer DEFAULT false NOT NULL,
	`connected_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`last_synced_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`user_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `adsense_connections_account_idx` ON `adsense_connections` (`account_name`);