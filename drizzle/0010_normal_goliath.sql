CREATE TABLE `api_rate_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`bucket` text NOT NULL,
	`window_start` integer NOT NULL,
	`hits` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `api_rate_limits_window_idx` ON `api_rate_limits` (`window_start`);