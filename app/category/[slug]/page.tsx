import { desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "../../../db";
import { posts, users } from "../../../db/schema";
import TaxonomyStoryGrid, { type TaxonomyStory } from "../../components/taxonomy-story-grid";
import { absoluteUrl } from "../../../lib/site";
import { taxonomySlug } from "../../../lib/posts";

export const dynamic = "force-dynamic";

async function loadCategory(slug: string) {
  if (!/^[a-z0-9-]{1,60}$/.test(slug)) return { name: "", stories: [] as TaxonomyStory[] };
  const rows = await getDb().select({ id: posts.id, title: posts.title, slug: posts.slug, excerpt: posts.excerpt, quickRead: posts.quickRead, externalUrl: posts.externalUrl, coverKey: posts.coverKey, coverAlt: posts.coverAlt, topic: posts.topic, tone: posts.tone, wordCount: posts.wordCount, author: users.displayName, handle: users.handle })
    .from(posts).innerJoin(users, eq(posts.authorId, users.id)).where(eq(posts.status, "published")).orderBy(desc(posts.publishedAt)).limit(200);
  const stories = rows.filter((row) => taxonomySlug(row.topic) === slug);
  const fallbackName = slug.split("-").map((part) => part ? part[0].toUpperCase() + part.slice(1) : "").join(" ");
  return { name: stories[0]?.topic || fallbackName, stories };
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params; const data = await loadCategory(slug);
  if (!data.name) return { title: "Category not found — BlogPress" };
  const description = `Read ${data.name} articles and SwipeRead stories from independent creators on BlogPress.`;
  return { title: `${data.name} articles — BlogPress`, description, alternates: { canonical: absoluteUrl(`/category/${slug}`) }, openGraph: { title: `${data.name} — BlogPress`, description, url: absoluteUrl(`/category/${slug}`), type: "website" } };
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params; const data = await loadCategory(slug); if (!data.name) notFound();
  const schema = { "@context": "https://schema.org", "@type": "CollectionPage", name: `${data.name} articles`, url: absoluteUrl(`/category/${slug}`), mainEntity: { "@type": "ItemList", numberOfItems: data.stories.length, itemListElement: data.stories.map((story, index) => ({ "@type": "ListItem", position: index + 1, name: story.title, url: absoluteUrl(`/@${story.handle}/${story.slug}`) })) } };
  return <main className="taxonomy-page"><header className="taxonomy-nav"><Link href="/" className="brand"><span className="brand-mark">B<span>p</span></span><span>BlogPress</span></Link><nav><Link href="/topics">Trending topics</Link><Link href="/swipe">Open SwipeRead</Link></nav></header><section className="taxonomy-hero"><span>CATEGORY</span><h1>{data.name}</h1><p>{data.stories.length} thoughtful {data.stories.length === 1 ? "story" : "stories"} from BlogPress creators.</p></section><section className="taxonomy-results"><TaxonomyStoryGrid stories={data.stories}/></section><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }}/></main>;
}
