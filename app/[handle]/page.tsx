import { and, desc, eq } from "drizzle-orm";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getDb } from "../../db";
import { posts, users } from "../../db/schema";
import { readingTime } from "../../lib/posts";
import { mediaUrl } from "../../lib/media";
import { FollowButton } from "../components/engagement";
import { absoluteUrl } from "../../lib/site";
import SupportLink from "../components/support-link";

export const dynamic = "force-dynamic";
type Params = { handle: string };

async function loadAuthor(rawHandle: string) {
  const handle = decodeURIComponent(rawHandle).replace(/^@/, "").toLowerCase();
  try {
    const db = getDb();
    const profile = (await db.select({
      id: users.id, displayName: users.displayName, handle: users.handle, bio: users.bio, avatarKey: users.avatarKey,
      websiteUrl: users.websiteUrl, xUrl: users.xUrl, linkedinUrl: users.linkedinUrl,
      preferredLanguage: users.preferredLanguage, supportUrl: users.supportUrl, supportLabel: users.supportLabel,
    }).from(users).where(and(eq(users.handle, handle), eq(users.onboardingComplete, true))).limit(1))[0];
    if (!profile) return null;
    const stories = await db.select({
      id: posts.id, slug: posts.slug, title: posts.title, excerpt: posts.excerpt,
      quickRead: posts.quickRead, externalUrl: posts.externalUrl, coverKey: posts.coverKey, coverAlt: posts.coverAlt, topic: posts.topic,
      tone: posts.tone, wordCount: posts.wordCount, publishedAt: posts.publishedAt,
    }).from(posts).where(and(eq(posts.authorId, profile.id), eq(posts.status, "published"))).orderBy(desc(posts.publishedAt));
    return { profile, stories };
  } catch { return null; }
}

export async function generateMetadata({ params }: { params: Promise<Params> }): Promise<Metadata> {
  const data = await loadAuthor((await params).handle);
  if (!data) return { title: "Author not found — BlogPress" };
  const description = data.profile.bio.slice(0, 160);
  return {
    title: `${data.profile.displayName} (@${data.profile.handle}) — BlogPress`, description,
    alternates: { canonical: absoluteUrl(`/@${data.profile.handle}`) },
    openGraph: { title: data.profile.displayName, description, type: "profile", url: absoluteUrl(`/@${data.profile.handle}`), siteName: "BlogPress", images: [] },
    twitter: { card: "summary", title: data.profile.displayName, description, images: [] },
  };
}

export default async function AuthorPage({ params }: { params: Promise<Params> }) {
  const data = await loadAuthor((await params).handle);
  if (!data) notFound();
  const { profile, stories } = data;
  const initials = profile.displayName.split(/\s+/).slice(0, 2).map((part) => part[0]).join("").toUpperCase();
  const totalWords = stories.reduce((sum, story) => sum + story.wordCount, 0);
  const structuredData = {
    "@context": "https://schema.org", "@type": "ProfilePage", mainEntity: {
      "@type": "Person", name: profile.displayName, identifier: `@${profile.handle}`,
      description: profile.bio, url: absoluteUrl(`/@${profile.handle}`),
      image: profile.avatarKey ? absoluteUrl(mediaUrl(profile.avatarKey)!) : undefined,
      sameAs: [profile.websiteUrl, profile.xUrl, profile.linkedinUrl].filter(Boolean),
    },
  };
  return (
    <main className="author-page">
      <header className="author-nav"><Link href="/" className="brand"><span className="brand-mark">B<span>p</span></span><span>BlogPress</span></Link><nav><Link href="/swipe">Explore</Link><Link href="/onboarding">Start writing</Link></nav></header>
      <section className="author-hero">
        <div className="author-identity"><span className={`author-page-avatar ${profile.avatarKey ? "has-image" : ""}`}>{profile.avatarKey ? <img src={mediaUrl(profile.avatarKey)!} alt={`${profile.displayName} profile`} /> : initials}</span><div><span>VERIFIED BLOGPRESS CREATOR</span><h1>{profile.displayName}</h1><b>@{profile.handle}</b></div></div>
        <p>{profile.bio}</p>
        <div className="author-links">{profile.websiteUrl && <a href={profile.websiteUrl}>Website ↗</a>}{profile.xUrl && <a href={profile.xUrl}>X / Twitter ↗</a>}{profile.linkedinUrl && <a href={profile.linkedinUrl}>LinkedIn ↗</a>}</div>
        <div className="author-stats"><span><strong>{stories.length}</strong>Published stories</span><span><strong>{totalWords.toLocaleString("en-IN")}</strong>Words shared</span><span><strong>{profile.preferredLanguage === "hi" ? "हिन्दी" : "English"}</strong>Primary language</span><div className="author-stat-actions"><FollowButton authorId={profile.id}/>{profile.supportUrl && <SupportLink authorId={profile.id} url={profile.supportUrl} label={profile.supportLabel} source="profile"/>}</div></div>
      </section>
      <section className="author-content">
        <div className="author-content-heading"><span>STORIES BY {profile.displayName.toUpperCase()}</span><h2>Published ideas</h2></div>
        {stories.length ? <div className="author-story-grid">{stories.map((story, index) => {
          const href = story.externalUrl || `/@${profile.handle}/${story.slug}`;
          return <article key={story.id}><Link href={href} className={`author-story-art ${story.tone} ${story.coverKey ? "has-cover" : ""}`}>{story.coverKey && <img src={mediaUrl(story.coverKey)!} alt={story.coverAlt || ""} />}<span>{story.topic.toUpperCase()}</span><i/><b>0{index + 1}</b></Link><div><small>{readingTime(story.wordCount)} · {story.externalUrl ? "Creator website" : "BlogPress"}</small><h3><Link href={href}>{story.title}</Link></h3><p>{story.quickRead || story.excerpt}</p><Link href={href}>Continue reading <span>{story.externalUrl ? "↗" : "→"}</span></Link></div></article>;
        })}</div> : <div className="author-empty"><span>✦</span><h3>The first story is still being written.</h3><p>Follow this creator to see their next published idea.</p></div>}
      </section>
      <footer className="author-footer"><span>BlogPress</span><p>Swipe. Read. Discover.</p><Link href="/swipe">Open SwipeRead →</Link></footer>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    </main>
  );
}
