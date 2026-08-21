import { desc, eq } from "drizzle-orm";
import { getDb } from "../../db";
import { posts, users } from "../../db/schema";
import { absoluteUrl, SITE_NAME, SITE_URL } from "../../lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  let stories: Array<{ title: string; slug: string; handle: string; excerpt: string; quickRead: string; author: string; topic: string }> = [];
  try {
    stories = await getDb().select({ title: posts.title, slug: posts.slug, handle: users.handle, excerpt: posts.excerpt, quickRead: posts.quickRead, author: users.displayName, topic: posts.topic }).from(posts)
      .innerJoin(users, eq(posts.authorId, users.id)).where(eq(posts.status, "published")).orderBy(desc(posts.publishedAt)).limit(100);
  } catch { stories = []; }
  const links = stories.map((story) => `- [${story.title}](${absoluteUrl(`/@${story.handle}/${story.slug}`)}): ${story.quickRead || story.excerpt} — ${story.author}, ${story.topic}`).join("\n");
  const body = `# ${SITE_NAME}\n\n> BlogPress is an open publishing platform built around SwipeRead, a focused one-story-at-a-time reading feed.\n\n## Primary URLs\n\n- [Homepage](${SITE_URL}): Product overview and creator publishing entry point.\n- [SwipeRead](${absoluteUrl("/swipe")}): Interactive story discovery feed.\n- [Public search](${absoluteUrl("/search")}): Search published stories, topics and creators.\n- [RSS feed](${absoluteUrl("/rss.xml")}): Latest published stories.\n- [XML sitemap](${absoluteUrl("/sitemap.xml")}): Canonical public URLs.\n\n## Content model\n\n- Every published story has one canonical BlogPress URL and a public author profile.\n- Some creators provide an external original-article URL. BlogPress labels this clearly and links to the creator website for the full read.\n- Public story text may be quoted briefly with attribution and a canonical link.\n- Drafts, dashboards, private account data, APIs and moderation surfaces are not public content.\n\n## Published stories\n\n${links || "No creator stories are published yet."}\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" } });
}
