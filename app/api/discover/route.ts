import { and, desc, eq, like, or } from "drizzle-orm";
import { getDb } from "../../../db";
import { follows, interactions, posts, readingEvents, users } from "../../../db/schema";
import type { Story } from "../../../lib/editorial-stories";
import { requireApiUser } from "../../../lib/current-user";
import { getChatGPTUser } from "../../chatgpt-auth";
import { mediaUrl } from "../../../lib/media";
import { parseTags, readingTime } from "../../../lib/posts";

const selection = {
  id: posts.id, title: posts.title, slug: posts.slug, excerpt: posts.excerpt, quickRead: posts.quickRead,
  content: posts.content, externalUrl: posts.externalUrl, coverKey: posts.coverKey, coverAlt: posts.coverAlt,
  topic: posts.topic, tags: posts.tags, tone: posts.tone, wordCount: posts.wordCount, authorId: users.id,
  author: users.displayName, handle: users.handle, supportUrl: users.supportUrl, supportLabel: users.supportLabel,
  publishedAt: posts.publishedAt, language: posts.language,
};

function toStory(row: any, recommendationReason?: string): Story {
  return {
    id: row.id, authorId: row.authorId, externalUrl: row.externalUrl, coverUrl: mediaUrl(row.coverKey), coverAlt: row.coverAlt,
    slug: row.slug, handle: row.handle, topic: row.topic.toUpperCase(), tone: row.tone, author: row.author,
    initials: row.author.split(/\s+/).slice(0, 2).map((part: string) => part[0]).join("").toUpperCase(),
    role: `@${row.handle} on BlogPress`, time: readingTime(row.wordCount), title: row.title,
    dek: row.quickRead || row.excerpt, body: row.content.split(/\n\s*\n/).filter(Boolean), likes: "0", comments: "0", supportUrl: row.supportUrl, supportLabel: row.supportLabel,
    publishedAt: row.publishedAt, language: row.language, tags: parseTags(row.tags), recommendationReason,
  };
}

export async function GET(request: Request) {
  try {
    const params = new URL(request.url).searchParams;
    const mode = params.get("mode") || "latest";
    const query = (params.get("q") || "").trim().slice(0, 100);
    const topic = (params.get("topic") || "").trim().slice(0, 50);
    const filter = and(
      eq(posts.status, "published"),
      query ? or(like(posts.title, `%${query}%`), like(posts.excerpt, `%${query}%`), like(posts.quickRead, `%${query}%`), like(users.displayName, `%${query}%`)) : undefined,
      topic ? eq(posts.topic, topic) : undefined,
    );
    const db = getDb();
    let rows;
    if (mode === "for-you") {
      rows = await db.select(selection).from(posts).innerJoin(users, eq(posts.authorId, users.id))
        .where(filter).orderBy(desc(posts.publishedAt)).limit(100);
      const identity = await getChatGPTUser();
      const viewer = identity ? (await db.select({ id: users.id }).from(users).where(eq(users.email, identity.email)).limit(1))[0] : null;
      if (!viewer) return Response.json({ personalized: false, stories: rows.map((row) => toStory(row, `Fresh in ${row.topic}`)) });
      const [interactionSignals, readingSignals, followedAuthors] = await Promise.all([
        db.select({ postId: interactions.postId, type: interactions.type, topic: posts.topic }).from(interactions).innerJoin(posts, eq(interactions.postId, posts.id)).where(eq(interactions.userId, viewer.id)).limit(100),
        db.select({ postId: readingEvents.postId, eventType: readingEvents.eventType, topic: posts.topic }).from(readingEvents).innerJoin(posts, eq(readingEvents.postId, posts.id)).where(eq(readingEvents.userId, viewer.id)).orderBy(desc(readingEvents.createdAt)).limit(150),
        db.select({ authorId: follows.authorId }).from(follows).where(eq(follows.followerId, viewer.id)),
      ]);
      const topicWeights = new Map<string, number>();
      const seen = new Set<string>();
      const followed = new Set(followedAuthors.map((item) => item.authorId));
      const addTopic = (topicName: string, points: number) => topicWeights.set(topicName, (topicWeights.get(topicName) || 0) + points);
      interactionSignals.forEach((item) => { seen.add(item.postId); addTopic(item.topic, item.type === "bookmark" ? 5 : 4); });
      readingSignals.forEach((item) => { seen.add(item.postId); if (item.eventType === "complete") addTopic(item.topic, 4); else if (item.eventType === "full_read") addTopic(item.topic, 2); });
      const ranked = rows.map((row) => {
        const ageDays = Math.max(0, (Date.now() - new Date(row.publishedAt || 0).getTime()) / 86400000);
        const topicScore = topicWeights.get(row.topic) || 0;
        const followsAuthor = followed.has(row.authorId);
        const score = Math.max(0, 14 - ageDays) * .45 + topicScore + (followsAuthor ? 9 : 0) + (seen.has(row.id) ? -4 : 2);
        const reason = followsAuthor ? `From a creator you follow` : topicScore > 0 ? `Because you read ${row.topic}` : `Fresh in ${row.topic}`;
        return { row, score, reason };
      }).sort((a, b) => b.score - a.score);
      return Response.json({ personalized: interactionSignals.length + readingSignals.length + followedAuthors.length > 0, stories: ranked.slice(0, 50).map((item) => toStory(item.row, item.reason)) });
    } else if (mode === "saved") {
      const viewer = await requireApiUser();
      if (!viewer) return Response.json({ error: "Sign in required" }, { status: 401 });
      rows = await db.select(selection).from(posts).innerJoin(users, eq(posts.authorId, users.id))
        .innerJoin(interactions, eq(interactions.postId, posts.id))
        .where(and(filter, eq(interactions.userId, viewer.id), eq(interactions.type, "bookmark")))
        .orderBy(desc(interactions.createdAt)).limit(50);
    } else if (mode === "following") {
      const viewer = await requireApiUser();
      if (!viewer) return Response.json({ error: "Sign in required" }, { status: 401 });
      rows = await db.select(selection).from(posts).innerJoin(users, eq(posts.authorId, users.id))
        .innerJoin(follows, eq(follows.authorId, posts.authorId))
        .where(and(filter, eq(follows.followerId, viewer.id)))
        .orderBy(desc(posts.publishedAt)).limit(50);
    } else {
      rows = await db.select(selection).from(posts).innerJoin(users, eq(posts.authorId, users.id))
        .where(filter).orderBy(desc(posts.publishedAt)).limit(50);
    }
    return Response.json({ stories: rows.map(toStory) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to discover stories" }, { status: 500 });
  }
}
