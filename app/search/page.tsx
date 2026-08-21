import { and, desc, eq, like, or } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { getDb } from "../../db";
import { posts, users } from "../../db/schema";
import { absoluteUrl } from "../../lib/site";
import { mediaUrl } from "../../lib/media";
import { readingTime } from "../../lib/posts";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Search stories — BlogPress",
  description: "Search BlogPress stories, topics and independent creators.",
  alternates: { canonical: absoluteUrl("/search") },
  robots: { index: false, follow: true },
};

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const query = String((await searchParams).q || "").trim().slice(0, 100);
  let results: Array<{ id: string; title: string; slug: string; excerpt: string; quickRead: string; externalUrl: string | null; coverKey: string | null; coverAlt: string; topic: string; tone: string; wordCount: number; publishedAt: string | null; author: string; handle: string }> = [];
  try {
    const filter = and(eq(posts.status, "published"), query ? or(like(posts.title, `%${query}%`), like(posts.excerpt, `%${query}%`), like(posts.quickRead, `%${query}%`), like(posts.content, `%${query}%`), like(posts.topic, `%${query}%`), like(posts.tags, `%${query}%`), like(users.displayName, `%${query}%`)) : undefined);
    results = await getDb().select({ id: posts.id, title: posts.title, slug: posts.slug, excerpt: posts.excerpt, quickRead: posts.quickRead, externalUrl: posts.externalUrl, coverKey: posts.coverKey, coverAlt: posts.coverAlt, topic: posts.topic, tone: posts.tone, wordCount: posts.wordCount, publishedAt: posts.publishedAt, author: users.displayName, handle: users.handle })
      .from(posts).innerJoin(users, eq(posts.authorId, users.id)).where(filter).orderBy(desc(posts.publishedAt)).limit(40);
  } catch { results = []; }
  const listData = query ? { "@context": "https://schema.org", "@type": "SearchResultsPage", name: `Search results for ${query}`, url: absoluteUrl(`/search?q=${encodeURIComponent(query)}`), mainEntity: { "@type": "ItemList", numberOfItems: results.length, itemListElement: results.map((item, index) => ({ "@type": "ListItem", position: index + 1, url: absoluteUrl(`/@${item.handle}/${item.slug}`), name: item.title })) } } : null;
  return <main className="public-search-page">
    <header className="search-nav"><Link href="/" className="brand"><span className="brand-mark">B<span>p</span></span><span>BlogPress</span></Link><nav><Link href="/swipe">Open SwipeRead</Link><Link href="/onboarding">Start writing</Link></nav></header>
    <section className="search-hero"><span>DISCOVER BLOGPRESS</span><h1>Find an idea worth<br/><em>your attention.</em></h1><form action="/search" method="get"><span>⌕</span><input name="q" defaultValue={query} placeholder="Search stories, topics or creators" maxLength={100} aria-label="Search BlogPress"/><button>Search</button></form><div><Link href="/search?q=Technology">Technology</Link><Link href="/search?q=Design">Design</Link><Link href="/search?q=Money">Money</Link><Link href="/search?q=Culture">Culture</Link></div></section>
    <section className="search-results"><header><div><span>{query ? "SEARCH RESULTS" : "LATEST STORIES"}</span><h2>{query ? `Results for “${query}”` : "Fresh from creators"}</h2></div><small>{results.length} {results.length === 1 ? "story" : "stories"}</small></header>
      {results.length ? <div className="search-result-grid">{results.map((item) => { const href = item.externalUrl || `/@${item.handle}/${item.slug}`; return <article key={item.id}><Link href={href} className={`search-result-art ${item.tone} ${item.coverKey ? "has-cover" : ""}`}>{item.coverKey ? <img src={mediaUrl(item.coverKey)!} alt={item.coverAlt || ""}/> : <><span/><i/></>}<b>{item.topic}</b></Link><div><small>{item.author} · {readingTime(item.wordCount)}</small><h3><Link href={href}>{item.title}</Link></h3><p>{item.quickRead || item.excerpt}</p><Link href={href}>Continue reading <span>{item.externalUrl ? "↗" : "→"}</span></Link></div></article>; })}</div> : <div className="search-no-results"><span>⌕</span><h3>No matching stories yet</h3><p>Try a broader topic, creator name or another phrase.</p><Link href="/search">Browse latest stories</Link></div>}
    </section>
    <footer className="search-footer"><Link href="/">BlogPress</Link><span>Swipe. Read. Discover.</span><Link href="/rss.xml">RSS feed →</Link></footer>
    {listData && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(listData).replace(/</g, "\\u003c") }}/>} 
  </main>;
}
