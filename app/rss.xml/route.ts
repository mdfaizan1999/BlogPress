import { desc, eq } from "drizzle-orm";
import { getDb } from "../../db";
import { posts, users } from "../../db/schema";
import { absoluteUrl, escapeXml, SITE_NAME, SITE_URL } from "../../lib/site";

export const dynamic = "force-dynamic";

export async function GET() {
  let items: Array<Record<string, string | null>> = [];
  try {
    items = await getDb().select({
      title: posts.title, slug: posts.slug, excerpt: posts.excerpt, quickRead: posts.quickRead,
      topic: posts.topic, publishedAt: posts.publishedAt, updatedAt: posts.updatedAt,
      author: users.displayName, handle: users.handle,
    }).from(posts).innerJoin(users, eq(posts.authorId, users.id))
      .where(eq(posts.status, "published")).orderBy(desc(posts.publishedAt)).limit(50);
  } catch { items = []; }
  const entries = items.map((item) => {
    const link = absoluteUrl(`/@${item.handle}/${item.slug}`);
    return `<item><title>${escapeXml(item.title || "Untitled")}</title><link>${escapeXml(link)}</link><guid isPermaLink="true">${escapeXml(link)}</guid><description>${escapeXml(item.quickRead || item.excerpt || "")}</description><author>${escapeXml(item.author || "BlogPress creator")}</author><category>${escapeXml(item.topic || "Ideas")}</category><pubDate>${new Date(item.publishedAt || item.updatedAt || Date.now()).toUTCString()}</pubDate></item>`;
  }).join("");
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${SITE_NAME}</title><link>${SITE_URL}</link><description>Thoughtful writing from independent creators, designed for SwipeRead.</description><language>en</language><atom:link href="${absoluteUrl("/rss.xml")}" rel="self" type="application/rss+xml"/>${entries}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8", "Cache-Control": "public, max-age=900" } });
}
