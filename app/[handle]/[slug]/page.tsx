import { and, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "../../../db";
import { posts, users } from "../../../db/schema";
import { editorialStories, type Story } from "../../../lib/editorial-stories";
import { mediaUrl } from "../../../lib/media";
import { parseTags, readingTime, taxonomySlug } from "../../../lib/posts";
import ReadingTracker from "./reading-tracker";
import { ArticleEngagement, FollowButton } from "../../components/engagement";
import { absoluteUrl } from "../../../lib/site";
import SupportLink from "../../components/support-link";
import MarkdownContent from "../../components/markdown-content";
import AdsenseSlot from "../../components/adsense-slot";

export const dynamic = "force-dynamic";
type RouteParams = { handle: string; slug: string };

async function loadStory(params: RouteParams): Promise<Story | null> {
  const cleanHandle = decodeURIComponent(params.handle).replace(/^@/, "").toLowerCase();
  const slug = decodeURIComponent(params.slug);
  try {
    const row = (await getDb().select({
      id: posts.id, authorId: users.id, slug: posts.slug, title: posts.title, excerpt: posts.excerpt,
      quickRead: posts.quickRead, content: posts.content, coverKey: posts.coverKey, coverAlt: posts.coverAlt, topic: posts.topic, tags: posts.tags,
      tone: posts.tone, wordCount: posts.wordCount, language: posts.language, publishedAt: posts.publishedAt, updatedAt: posts.updatedAt, author: users.displayName,
      handle: users.handle, bio: users.bio, supportUrl: users.supportUrl, supportLabel: users.supportLabel,
    }).from(posts).innerJoin(users, eq(posts.authorId, users.id))
      .where(and(eq(posts.slug, slug), eq(users.handle, cleanHandle), eq(posts.status, "published"))).limit(1))[0];
    if (row) return {
      id: row.id, authorId: row.authorId, coverUrl: mediaUrl(row.coverKey), coverAlt: row.coverAlt, slug: row.slug, handle: row.handle, topic: row.topic.toUpperCase(), tone: row.tone,
      author: row.author, initials: row.author.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
      role: row.bio, time: readingTime(row.wordCount), title: row.title,
      dek: row.quickRead || row.excerpt, body: row.content.split(/\n\s*\n/).filter(Boolean), content: row.content, tags: parseTags(row.tags), likes: "0", comments: "0", publishedAt: row.publishedAt, updatedAt: row.updatedAt, wordCount: row.wordCount, language: row.language, supportUrl: row.supportUrl, supportLabel: row.supportLabel,
    };
  } catch {
    // Editorial stories remain readable if the data service is temporarily unavailable.
  }
  return editorialStories.find((story) => story.handle === cleanHandle && story.slug === slug) ?? null;
}

export async function generateMetadata({ params }: { params: Promise<RouteParams> }): Promise<Metadata> {
  const story = await loadStory(await params);
  if (!story) return { title: "Story not found — BlogPress" };
  const description = story.dek.slice(0, 160);
  return {
    title: `${story.title} — BlogPress`, description,
    alternates: { canonical: absoluteUrl(`/@${story.handle}/${story.slug}`) },
    openGraph: { title: story.title, description, type: "article", url: absoluteUrl(`/@${story.handle}/${story.slug}`), siteName: "BlogPress", publishedTime: story.publishedAt || undefined, modifiedTime: story.updatedAt || undefined, authors: [absoluteUrl(`/@${story.handle}`)], images: story.coverUrl ? [absoluteUrl(story.coverUrl)] : [] },
    twitter: { card: story.coverUrl ? "summary_large_image" : "summary", title: story.title, description, images: story.coverUrl ? [absoluteUrl(story.coverUrl)] : [] },
  };
}

export default async function ArticlePage({ params }: { params: Promise<RouteParams> }) {
  const story = await loadStory(await params);
  if (!story) notFound();
  const canonicalPath = absoluteUrl(`/@${story.handle}/${story.slug}`);
  const structuredData = { "@context": "https://schema.org", "@graph": [
    { "@type": "Article", "@id": `${canonicalPath}#article`, headline: story.title, description: story.dek, author: { "@type": "Person", name: story.author, url: absoluteUrl(`/@${story.handle}`) }, publisher: { "@type": "Organization", name: "BlogPress", url: absoluteUrl("/"), logo: { "@type": "ImageObject", url: absoluteUrl("/favicon.svg") } }, image: story.coverUrl ? absoluteUrl(story.coverUrl) : undefined, datePublished: story.publishedAt || undefined, dateModified: story.updatedAt || story.publishedAt || undefined, wordCount: story.wordCount || undefined, articleSection: story.topic, keywords: story.tags?.join(", ") || undefined, inLanguage: story.language || "en", isAccessibleForFree: true, mainEntityOfPage: canonicalPath },
    { "@type": "BreadcrumbList", itemListElement: [{ "@type": "ListItem", position: 1, name: "BlogPress", item: absoluteUrl("/") }, { "@type": "ListItem", position: 2, name: story.author, item: absoluteUrl(`/@${story.handle}`) }, { "@type": "ListItem", position: 3, name: story.title, item: canonicalPath }] },
  ] };

  return (
    <main className="article-page">
      <ReadingTracker postId={story.id} />
      <header className="article-nav">
        <Link href="/" className="brand"><span className="brand-mark">B<span>p</span></span><span>BlogPress</span></Link>
        <Link href="/swipe" className="back-to-feed"><span>←</span> Back to SwipeRead</Link>
        <Link href="/dashboard" className="article-write">Write a story <span>↗</span></Link>
      </header>

      <article className="article-layout">
        <aside className="article-share" aria-label="Article actions"><span>ENGAGE</span><ArticleEngagement postId={story.id}/></aside>
        <div className="article-main">
          <div className="article-heading">
            <Link className="article-topic" href={`/category/${taxonomySlug(story.topic)}`}>{story.topic}</Link>
            <h1>{story.title}</h1>
            <p>{story.dek}</p>
            <div className="article-author"><span className={`large-avatar ${story.tone}`}>{story.initials}</span><div><Link href={`/@${story.handle}`}><strong>{story.author}</strong></Link><small>{story.role}</small><span>{story.time} · Published on BlogPress</span></div>{story.authorId ? <FollowButton authorId={story.authorId}/> : <button>＋ Follow</button>}</div>
          </div>

          <div className={`article-hero-art ${story.tone} ${story.coverUrl ? "has-cover" : ""}`}>{story.coverUrl ? <img src={story.coverUrl} alt={story.coverAlt || ""} /> : <><span/><i/></>}<b>{story.topic}</b></div>

          <div className="article-body">
            <MarkdownContent content={story.content || story.body.join("\n\n")} className="article-markdown" />
            {story.authorId ? <AdsenseSlot authorId={story.authorId} /> : null}
            {story.tags?.length ? <div className="article-tags" aria-label="Story tags">{story.tags.map((tag) => <Link href={`/tag/${taxonomySlug(tag)}`} key={tag}>#{tag}</Link>)}</div> : null}
            <div className="article-end-mark"><span>Bp</span><p>You reached the end of this story.</p></div>
          </div>

          <footer className="article-footer-card">
            <span className={`large-avatar ${story.tone}`}>{story.initials}</span><div><small>WRITTEN BY</small><h2><Link href={`/@${story.handle}`}>{story.author}</Link></h2><p>{story.role}. Follow for more thoughtful stories.</p></div><div className="article-creator-actions">{story.authorId ? <FollowButton authorId={story.authorId}/> : <button>＋ Follow</button>}{story.authorId && story.supportUrl && <SupportLink authorId={story.authorId} postId={story.id} url={story.supportUrl} label={story.supportLabel || "Support my work"} source="article"/>}</div>
          </footer>
          <div className="return-to-swipe"><span>Ready for another idea?</span><Link href="/swipe">Return to SwipeRead <b>↓</b></Link></div>
        </div>
        <aside className="article-toc"><span>IN THIS STORY</span><a href="#">The central idea</a><a href="#">A different rhythm</a><a href="#">What to carry forward</a><div><strong>{story.likes}</strong><small>reader appreciations</small></div></aside>
      </article>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    </main>
  );
}
