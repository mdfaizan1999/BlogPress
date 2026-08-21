import { and, desc, eq, like } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "../../../db";
import { posts, users } from "../../../db/schema";
import TaxonomyStoryGrid from "../../components/taxonomy-story-grid";
import { absoluteUrl } from "../../../lib/site";
import { parseTags, taxonomySlug } from "../../../lib/posts";

export const dynamic = "force-dynamic";

async function loadTag(slug: string) {
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return { name: "", stories: [] };
  const rows = await getDb().select({ id: posts.id, title: posts.title, slug: posts.slug, excerpt: posts.excerpt, quickRead: posts.quickRead, externalUrl: posts.externalUrl, coverKey: posts.coverKey, coverAlt: posts.coverAlt, topic: posts.topic, tags: posts.tags, tone: posts.tone, wordCount: posts.wordCount, author: users.displayName, handle: users.handle })
    .from(posts).innerJoin(users, eq(posts.authorId, users.id)).where(and(eq(posts.status, "published"), like(posts.tagSlugs, `%|${slug}|%`))).orderBy(desc(posts.publishedAt)).limit(100);
  const name = rows.flatMap((row) => parseTags(row.tags)).find((tag) => taxonomySlug(tag) === slug) || "";
  return { name, stories: rows };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const data = await loadTag(slug);
  if (!data.name) return { title: "Tag not found — BlogPress" };
  const description = `Explore articles tagged ${data.name} on BlogPress.`;
  return { title: `#${data.name} articles — BlogPress`, description, alternates: { canonical: absoluteUrl(`/tag/${slug}`) } };
}

export default async function TagPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const data = await loadTag(slug); if (!data.name) notFound();
  return <main className="taxonomy-page"><header className="taxonomy-nav"><Link href="/" className="brand"><span className="brand-mark">B<span>p</span></span><span>BlogPress</span></Link><nav><Link href="/topics">Trending topics</Link><Link href="/swipe">Open SwipeRead</Link></nav></header><section className="taxonomy-hero tag"><span>TAG</span><h1>#{data.name}</h1><p>{data.stories.length} {data.stories.length === 1 ? "story" : "stories"} connected by this idea.</p></section><section className="taxonomy-results"><TaxonomyStoryGrid stories={data.stories}/></section></main>;
}
