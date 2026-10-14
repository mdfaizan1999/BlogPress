CREATE TABLE `dm_conversations` (
	`id` text PRIMARY KEY NOT NULL,
	`user_a` text NOT NULL,
	`user_b` text NOT NULL,
	`requester_id` text NOT NULL,
	`recipient_id` text NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`read_a` integer DEFAULT 0 NOT NULL,
	`read_b` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`user_a`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`user_b`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dm_pair` ON `dm_conversations` (`user_a`,`user_b`);--> statement-breakpoint
CREATE INDEX `dm_inbox_a` ON `dm_conversations` (`user_a`,`updated_at`);--> statement-breakpoint
CREATE INDEX `dm_inbox_b` ON `dm_conversations` (`user_b`,`updated_at`);--> statement-breakpoint
CREATE INDEX `dm_request_rate` ON `dm_conversations` (`requester_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `dm_messages` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`conversation_id` text NOT NULL,
	`sender_id` text NOT NULL,
	`client_id` text NOT NULL,
	`content` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`conversation_id`) REFERENCES `dm_conversations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `dm_message_once` ON `dm_messages` (`conversation_id`,`sender_id`,`client_id`);--> statement-breakpoint
CREATE INDEX `dm_thread` ON `dm_messages` (`conversation_id`,`id`);--> statement-breakpoint
CREATE INDEX `dm_send_rate` ON `dm_messages` (`sender_id`,`created_at`);