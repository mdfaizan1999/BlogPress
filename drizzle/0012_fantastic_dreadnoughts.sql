CREATE TABLE `content_health` (
	`post_id` text PRIMARY KEY NOT NULL,
	`revision` text NOT NULL,
	`report_json` text NOT NULL,
	`checked_at` text NOT NULL,
	`lease_until` text DEFAULT '' NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `post_reading_meta` (
	`post_id` text PRIMARY KEY NOT NULL,
	`language` text DEFAULT 'und' NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `reader_preferences` (
	`user_id` text PRIMARY KEY NOT NULL,
	`preferences_json` text DEFAULT '{}' NOT NULL,
	`updated_at` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `reading_progress` (
	`user_id` text NOT NULL,
	`post_id` text NOT NULL,
	`revision` text NOT NULL,
	`progress` integer DEFAULT 0 NOT NULL,
	`updated_at` text NOT NULL,
	PRIMARY KEY(`user_id`, `post_id`),
	FOREIGN KEY (`post_id`) REFERENCES `posts`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
/* FTS5 external-content index. Always join visible published posts before returning results. */
CREATE VIRTUAL TABLE story_search USING fts5(title,excerpt,content,topic,tags_json,content='posts',content_rowid='rowid',tokenize='unicode61');
--> statement-breakpoint
CREATE TRIGGER story_search_insert AFTER INSERT ON posts BEGIN INSERT INTO story_search(rowid,title,excerpt,content,topic,tags_json) VALUES(new.rowid,new.title,new.excerpt,new.content,new.topic,new.tags_json); END;
--> statement-breakpoint
CREATE TRIGGER story_search_delete AFTER DELETE ON posts BEGIN INSERT INTO story_search(story_search,rowid,title,excerpt,content,topic,tags_json) VALUES('delete',old.rowid,old.title,old.excerpt,old.content,old.topic,old.tags_json); END;
--> statement-breakpoint
CREATE TRIGGER story_search_update AFTER UPDATE ON posts BEGIN INSERT INTO story_search(story_search,rowid,title,excerpt,content,topic,tags_json) VALUES('delete',old.rowid,old.title,old.excerpt,old.content,old.topic,old.tags_json); INSERT INTO story_search(rowid,title,excerpt,content,topic,tags_json) VALUES(new.rowid,new.title,new.excerpt,new.content,new.topic,new.tags_json); END;
--> statement-breakpoint
INSERT INTO story_search(story_search) VALUES('rebuild');
