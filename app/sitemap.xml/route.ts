import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../db";
import { posts, users } from "../../db/schema";
import { absoluteUrl, escapeXml } from "../../lib/site";
import { parseTags, taxonomySlug } from "../../lib/posts";

export const dynamic = "force-dynamic";

export async function GET() {
  const urls: Array<{ loc: string; lastmod?: string; priority: string }> = [
    { loc: absoluteUrl("/"), priority: "1.0" }, { loc: absoluteUrl("/swipe"), priority: "0.9" }, { loc: absoluteUrl("/topics"), priority: "0.8" },
    { loc: absoluteUrl("/privacy"), priority: "0.4" }, { loc: absoluteUrl("/terms"), priority: "0.4" },
  ];
  try {
    const db = getDb();
    const [authors, stories] = await Promise.all([
      db.select({ handle: users.handle, updatedAt: users.updatedAt }).from(users).where(eq(users.onboardingComplete, true)),
      db.select({ slug: posts.slug, updatedAt: posts.updatedAt, topic: posts.topic, tags: posts.tags, handle: users.handle }).from(posts)
        .innerJoin(users, eq(posts.authorId, users.id)).where(and(eq(posts.status, "published"), eq(users.onboardingComplete, true))).orderBy(desc(posts.updatedAt)),
    ]);
    authors.forEach((author) => urls.push({ loc: absoluteUrl(`/@${author.handle}`), lastmod: author.updatedAt, priority: "0.7" }));
    stories.forEach((story) => urls.push({ loc: absoluteUrl(`/@${story.handle}/${story.slug}`), lastmod: story.updatedAt, priority: "0.8" }));
    const categories = new Set(stories.map((story) => taxonomySlug(story.topic)));
    const tags = new Set(stories.flatMap((story) => parseTags(story.tags).map(taxonomySlug)));
    categories.forEach((slug) => urls.push({ loc: absoluteUrl(`/category/${slug}`), priority: "0.7" }));
    tags.forEach((slug) => urls.push({ loc: absoluteUrl(`/tag/${slug}`), priority: "0.6" }));
  } catch { /* Core public routes remain discoverable during a data outage. */ }
  const body = urls.map((url) => `<url><loc>${escapeXml(url.loc)}</loc>${url.lastmod ? `<lastmod>${new Date(url.lastmod).toISOString()}</lastmod>` : ""}<changefreq>${url.priority === "1.0" ? "weekly" : "daily"}</changefreq><priority>${url.priority}</priority></url>`).join("");
  return new Response(`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${body}</urlset>`, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=1800" } });
}
