import { and, count, eq, gte, or, sql } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "../../db";
import { comments, interactions, posts, readingEvents } from "../../db/schema";
import { absoluteUrl } from "../../lib/site";
import { parseTags, taxonomySlug } from "../../lib/posts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Trending topics — BlogPress", description: "See what readers are opening, saving and discussing on BlogPress.", alternates: { canonical: absoluteUrl("/topics") } };

export default async function TopicsPage() {
  const db = getDb(); const since = sql<string>`datetime('now', '-30 days')`;
  const [categoryRows, readRows, interactionRows, commentRows, tagRows] = await Promise.all([
    db.select({ topic: posts.topic, total: count() }).from(posts).where(eq(posts.status, "published")).groupBy(posts.topic),
    db.select({ topic: posts.topic, total: count() }).from(readingEvents).innerJoin(posts, eq(readingEvents.postId, posts.id)).where(and(eq(posts.status, "published"), gte(readingEvents.createdAt, since), or(eq(readingEvents.eventType, "full_read"), eq(readingEvents.eventType, "complete")))).groupBy(posts.topic),
    db.select({ topic: posts.topic, total: count() }).from(interactions).innerJoin(posts, eq(interactions.postId, posts.id)).where(and(eq(posts.status, "published"), gte(interactions.createdAt, since))).groupBy(posts.topic),
    db.select({ topic: posts.topic, total: count() }).from(comments).innerJoin(posts, eq(comments.postId, posts.id)).where(and(eq(posts.status, "published"), eq(comments.status, "visible"), gte(comments.createdAt, since))).groupBy(posts.topic),
    db.select({ tags: posts.tags }).from(posts).where(eq(posts.status, "published")),
  ]);
  const value = (rows: Array<{ topic: string; total: number }>, topic: string) => rows.find((row) => row.topic === topic)?.total || 0;
  const categories = categoryRows.map((row) => { const reads = value(readRows, row.topic); const engagement = value(interactionRows, row.topic) + value(commentRows, row.topic); return { name: row.topic, stories: row.total, reads, engagement, score: reads + engagement * 3 + row.total * 2 }; }).sort((a, b) => b.score - a.score);
  const tagCounts = new Map<string, { name: string; total: number }>();
  tagRows.flatMap((row) => parseTags(row.tags)).forEach((name) => { const slug = taxonomySlug(name); const current = tagCounts.get(slug); tagCounts.set(slug, { name: current?.name || name, total: (current?.total || 0) + 1 }); });
  const tags = [...tagCounts.entries()].sort((a, b) => b[1].total - a[1].total).slice(0, 20);
  const maxScore = Math.max(1, ...categories.map((category) => category.score));
  return <main className="topics-page"><header className="taxonomy-nav"><Link href="/" className="brand"><span className="brand-mark">B<span>p</span></span><span>BlogPress</span></Link><nav><Link href="/search">Search</Link><Link href="/swipe">Open SwipeRead</Link></nav></header><section className="topics-hero"><span>WHAT READERS ARE INTO</span><h1>Trending on<br/><em>BlogPress.</em></h1><p>Ranked from meaningful reads, saves, likes and conversations during the last 30 days.</p></section><section className="topic-ranking"><header><span>TOP CATEGORIES</span><small>Updated from live reader signals</small></header>{categories.length ? categories.map((category, index) => <Link href={`/category/${taxonomySlug(category.name)}`} key={category.name}><b>{String(index + 1).padStart(2, "0")}</b><div><strong>{category.name}</strong><small>{category.stories} {category.stories === 1 ? "story" : "stories"} · {category.reads} meaningful reads</small><i style={{ width: `${Math.max(6, Math.round(category.score / maxScore * 100))}%` }}/></div><span>{category.engagement} engagements</span><em>→</em></Link>) : <div className="topics-empty">Categories will trend as creators publish and readers engage.</div>}</section><section className="trending-tags"><div><span>POPULAR TAGS</span><h2>Follow the conversation</h2></div><nav>{tags.length ? tags.map(([slug, tag]) => <Link href={`/tag/${slug}`} key={slug}>#{tag.name}<small>{tag.total}</small></Link>) : <span>Tags will appear after creators add them to stories.</span>}</nav></section></main>;
}
