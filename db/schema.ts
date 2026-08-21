import { sql } from "drizzle-orm";
import { index, integer, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

export const users = sqliteTable("users", {
  id: text("id").primaryKey(),
  email: text("email").notNull().unique(),
  displayName: text("display_name").notNull(),
  handle: text("handle").notNull().unique(),
  bio: text("bio").notNull().default("Ideas, notes and useful discoveries."),
  avatarKey: text("avatar_key"),
  websiteUrl: text("website_url"),
  xUrl: text("x_url"),
  linkedinUrl: text("linkedin_url"),
  supportUrl: text("support_url"),
  supportLabel: text("support_label").notNull().default("Support my work"),
  preferredLanguage: text("preferred_language").notNull().default("en"),
  role: text("role", { enum: ["member", "admin"] }).notNull().default("member"),
  onboardingComplete: integer("onboarding_complete", { mode: "boolean" }).notNull().default(false),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const posts = sqliteTable("posts", {
  id: text("id").primaryKey(),
  authorId: text("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  excerpt: text("excerpt").notNull().default(""),
  quickRead: text("quick_read").notNull().default(""),
  content: text("content").notNull().default(""),
  externalUrl: text("external_url"),
  coverKey: text("cover_key"),
  coverAlt: text("cover_alt").notNull().default(""),
  topic: text("topic").notNull().default("Ideas"),
  tags: text("tags").notNull().default(""),
  tagSlugs: text("tag_slugs").notNull().default(""),
  language: text("language").notNull().default("en"),
  tone: text("tone").notNull().default("violet"),
  status: text("status", { enum: ["draft", "published", "archived"] }).notNull().default("draft"),
  wordCount: integer("word_count").notNull().default(0),
  publishedAt: text("published_at"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("posts_author_idx").on(table.authorId),
  index("posts_status_published_idx").on(table.status, table.publishedAt),
]);

export const postRevisions = sqliteTable("post_revisions", {
  id: text("id").primaryKey(),
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  authorId: text("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  snapshot: text("snapshot").notNull(),
  reason: text("reason", { enum: ["autosave", "manual", "publish"] }).notNull().default("manual"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("post_revisions_post_idx").on(table.postId, table.createdAt)]);

export const interactions = sqliteTable("interactions", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["like", "bookmark"] }).notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("interactions_user_post_type_idx").on(table.userId, table.postId, table.type),
  index("interactions_post_idx").on(table.postId, table.type),
]);

export const comments = sqliteTable("comments", {
  id: text("id").primaryKey(),
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  body: text("body").notNull(),
  status: text("status", { enum: ["visible", "hidden"] }).notNull().default("visible"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("comments_post_idx").on(table.postId, table.createdAt)]);

export const follows = sqliteTable("follows", {
  id: text("id").primaryKey(),
  followerId: text("follower_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  authorId: text("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  uniqueIndex("follows_follower_author_idx").on(table.followerId, table.authorId),
  index("follows_author_idx").on(table.authorId),
]);

export const notifications = sqliteTable("notifications", {
  id: text("id").primaryKey(),
  recipientId: text("recipient_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  actorId: text("actor_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  type: text("type", { enum: ["like", "comment", "follow"] }).notNull(),
  postId: text("post_id").references(() => posts.id, { onDelete: "cascade" }),
  commentId: text("comment_id").references(() => comments.id, { onDelete: "cascade" }),
  readAt: text("read_at"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("notifications_recipient_idx").on(table.recipientId, table.createdAt),
  index("notifications_unread_idx").on(table.recipientId, table.readAt),
]);

export const reports = sqliteTable("reports", {
  id: text("id").primaryKey(),
  reporterId: text("reporter_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  postId: text("post_id").references(() => posts.id, { onDelete: "cascade" }),
  commentId: text("comment_id").references(() => comments.id, { onDelete: "cascade" }),
  reason: text("reason", { enum: ["spam", "harassment", "misinformation", "copyright", "other"] }).notNull(),
  details: text("details").notNull().default(""),
  status: text("status", { enum: ["open", "reviewed", "dismissed"] }).notNull().default("open"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("reports_status_idx").on(table.status, table.createdAt),
  index("reports_post_idx").on(table.postId),
]);

export const readingEvents = sqliteTable("reading_events", {
  id: text("id").primaryKey(),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  postId: text("post_id").notNull().references(() => posts.id, { onDelete: "cascade" }),
  eventType: text("event_type", { enum: ["impression", "full_read", "complete"] }).notNull(),
  progress: integer("progress").notNull().default(0),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("reading_events_post_idx").on(table.postId, table.eventType)]);

export const supportClicks = sqliteTable("support_clicks", {
  id: text("id").primaryKey(),
  authorId: text("author_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  userId: text("user_id").references(() => users.id, { onDelete: "set null" }),
  postId: text("post_id").references(() => posts.id, { onDelete: "set null" }),
  source: text("source", { enum: ["profile", "article", "swipe"] }).notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [
  index("support_clicks_author_idx").on(table.authorId, table.createdAt),
  index("support_clicks_post_idx").on(table.postId, table.createdAt),
]);

export const mediaAssets = sqliteTable("media_assets", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  objectKey: text("object_key").notNull().unique(),
  purpose: text("purpose", { enum: ["avatar", "cover"] }).notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("media_assets_owner_idx").on(table.ownerId, table.purpose)]);

export const apiRateLimits = sqliteTable("api_rate_limits", {
  key: text("key").primaryKey(),
  bucket: text("bucket").notNull(),
  windowStart: integer("window_start").notNull(),
  hits: integer("hits").notNull().default(1),
}, (table) => [index("api_rate_limits_window_idx").on(table.windowStart)]);

export const adsenseConnections = sqliteTable("adsense_connections", {
  userId: text("user_id").primaryKey().references(() => users.id, { onDelete: "cascade" }),
  encryptedRefreshToken: text("encrypted_refresh_token").notNull(),
  grantedScope: text("granted_scope").notNull().default("https://www.googleapis.com/auth/adsense.readonly"),
  accountName: text("account_name").notNull(),
  accountDisplayName: text("account_display_name").notNull(),
  accountState: text("account_state").notNull(),
  adClientName: text("ad_client_name"),
  adClientState: text("ad_client_state"),
  selectedAdUnitName: text("selected_ad_unit_name"),
  selectedAdUnitDisplayName: text("selected_ad_unit_display_name"),
  automaticInsertion: integer("automatic_insertion", { mode: "boolean" }).notNull().default(false),
  connectedAt: text("connected_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  lastSyncedAt: text("last_synced_at").notNull().default(sql`CURRENT_TIMESTAMP`),
  updatedAt: text("updated_at").notNull().default(sql`CURRENT_TIMESTAMP`),
}, (table) => [index("adsense_connections_account_idx").on(table.accountName)]);

export type Post = typeof posts.$inferSelect;
export type User = typeof users.$inferSelect;
