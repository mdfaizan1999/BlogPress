import { and, count, desc, eq } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { requireChatGPTUser, chatGPTSignOutPath } from "../chatgpt-auth";
import { getDb } from "../../db";
import { comments, follows, interactions, posts, readingEvents, supportClicks } from "../../db/schema";
import { ensureUser } from "../../lib/current-user";
import DashboardClient from "./dashboard-client";
import NotificationInbox from "../components/notification-inbox";
import AdsensePanel from "../components/adsense-panel";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const identity = await requireChatGPTUser("/dashboard");
  const user = await ensureUser(identity);
  if (!user.onboardingComplete) redirect("/onboarding");
  const db = getDb();
  const rows = await db.select().from(posts).where(eq(posts.authorId, user.id)).orderBy(desc(posts.updatedAt));
  const [readRows, interactionRows, commentRows, followerRows, supportRows] = await Promise.all([
    db.select({ postId: readingEvents.postId, type: readingEvents.eventType, total: count() }).from(readingEvents)
      .innerJoin(posts, eq(readingEvents.postId, posts.id)).where(eq(posts.authorId, user.id)).groupBy(readingEvents.postId, readingEvents.eventType),
    db.select({ postId: interactions.postId, type: interactions.type, total: count() }).from(interactions)
      .innerJoin(posts, eq(interactions.postId, posts.id)).where(eq(posts.authorId, user.id)).groupBy(interactions.postId, interactions.type),
    db.select({ postId: comments.postId, total: count() }).from(comments)
      .innerJoin(posts, eq(comments.postId, posts.id)).where(and(eq(posts.authorId, user.id), eq(comments.status, "visible"))).groupBy(comments.postId),
    db.select({ total: count() }).from(follows).where(eq(follows.authorId, user.id)),
    db.select({ total: count() }).from(supportClicks).where(eq(supportClicks.authorId, user.id)),
  ]);
  const storyStats = Object.fromEntries(rows.map((post) => [post.id, { impressions: 0, fullReads: 0, completes: 0, likes: 0, bookmarks: 0, comments: 0 }]));
  for (const item of readRows) {
    const stats = storyStats[item.postId]; if (!stats) continue;
    if (item.type === "impression") stats.impressions = item.total;
    if (item.type === "full_read") stats.fullReads = item.total;
    if (item.type === "complete") stats.completes = item.total;
  }
  for (const item of interactionRows) {
    const stats = storyStats[item.postId]; if (!stats) continue;
    if (item.type === "like") stats.likes = item.total;
    if (item.type === "bookmark") stats.bookmarks = item.total;
  }
  for (const item of commentRows) if (storyStats[item.postId]) storyStats[item.postId].comments = item.total;
  const totals = Object.values(storyStats).reduce((sum, item) => ({
    impressions: sum.impressions + item.impressions, fullReads: sum.fullReads + item.fullReads,
    completes: sum.completes + item.completes, likes: sum.likes + item.likes,
    bookmarks: sum.bookmarks + item.bookmarks, comments: sum.comments + item.comments,
  }), { impressions: 0, fullReads: 0, completes: 0, likes: 0, bookmarks: 0, comments: 0 });

  return (
    <main className="dashboard-shell">
      <aside className="dashboard-sidebar">
        <Link href="/" className="brand dashboard-brand"><span className="brand-mark">B<span>p</span></span><span>BlogPress</span></Link>
        <nav><Link href="/dashboard" className="active"><span>▦</span>Overview</Link><a href="#analytics"><span>↗</span>Analytics</a><a href="#monetization"><span>₹</span>Monetization</a><a href="#stories"><span>✦</span>Posts</a><a href="#moderation"><span>◉</span>Moderation</a>{user.role === "admin" && <Link href="/admin/moderation"><span>⚑</span>Admin reports</Link>}<Link href="/swipe" className="mobile-feed-link"><span>↗</span>View SwipeRead</Link><Link href={`/@${user.handle}`}><span>◎</span>Public profile</Link><Link href="/onboarding"><span>⚙</span>Profile settings</Link></nav>
        <div className="dashboard-user"><span>{user.displayName.slice(0, 2).toUpperCase()}</span><div><strong>{user.displayName}</strong><small>@{user.handle}</small></div></div>
      </aside>
      <section className="dashboard-main">
        <header className="dashboard-top"><div><span>CREATOR WORKSPACE</span><h1>Your stories</h1></div><div><NotificationInbox/><Link href="/swipe">Open feed</Link><a href={chatGPTSignOutPath("/")}>Sign out</a></div></header>
        <DashboardClient initialPosts={rows} authorName={user.displayName} initialAnalytics={{ totals: { ...totals, followers: followerRows[0]?.total ?? 0, supportClicks: supportRows[0]?.total ?? 0 }, stories: storyStats }} />
        <AdsensePanel />
      </section>
    </main>
  );
}
