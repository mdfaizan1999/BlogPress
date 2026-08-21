import { desc, eq } from "drizzle-orm";
import { getDb } from "../../db";
import { posts, users } from "../../db/schema";
import type { Story } from "../../lib/editorial-stories";
import { mediaUrl } from "../../lib/media";
import { parseTags, readingTime } from "../../lib/posts";
import SwipeFeed from "./swipe-feed";
import type { Metadata } from "next";
import { absoluteUrl } from "../../lib/site";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "SwipeRead — Discover stories on BlogPress",
  description: "Swipe through thoughtful articles, follow independent creators and continue to the full story.",
  alternates: { canonical: absoluteUrl("/swipe") },
  openGraph: { title: "SwipeRead — BlogPress", description: "Discover one thoughtful story at a time.", url: absoluteUrl("/swipe"), siteName: "BlogPress", type: "website", images: [absoluteUrl("/og.png")] },
  twitter: { card: "summary_large_image", title: "SwipeRead — BlogPress", description: "Discover one thoughtful story at a time.", images: [absoluteUrl("/og.png")] },
};

export default async function SwipePage() {
  let published: Story[] = [];
  try {
    const rows = await getDb().select({
      id: posts.id, title: posts.title, excerpt: posts.excerpt, quickRead: posts.quickRead,
      content: posts.content, externalUrl: posts.externalUrl, coverKey: posts.coverKey, coverAlt: posts.coverAlt, topic: posts.topic, tags: posts.tags, tone: posts.tone, wordCount: posts.wordCount,
      authorId: users.id, author: users.displayName, handle: users.handle, supportUrl: users.supportUrl, supportLabel: users.supportLabel,
    }).from(posts).innerJoin(users, eq(posts.authorId, users.id))
      .where(eq(posts.status, "published")).orderBy(desc(posts.publishedAt)).limit(25);
    published = rows.map((post) => ({
      id: post.id, authorId: post.authorId, externalUrl: post.externalUrl, coverUrl: mediaUrl(post.coverKey), coverAlt: post.coverAlt, slug: post.slug, handle: post.handle, topic: post.topic.toUpperCase(), tone: post.tone,
      author: post.author, initials: post.author.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
      role: `@${post.handle} on BlogPress`, time: readingTime(post.wordCount),
      title: post.title, dek: post.quickRead || post.excerpt,
      body: post.content.split(/\n\s*\n/).filter(Boolean), tags: parseTags(post.tags), likes: "0", comments: "0", supportUrl: post.supportUrl, supportLabel: post.supportLabel,
    }));
  } catch {
    published = [];
  }
  return <SwipeFeed initialStories={published} />;
}
