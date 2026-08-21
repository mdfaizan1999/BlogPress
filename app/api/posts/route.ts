import { desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { postRevisions, posts, users } from "../../../db/schema";
import { requireApiUser } from "../../../lib/current-user";
import { cleanExternalUrl, cleanText, countWords, makeSlug, normalizeTags } from "../../../lib/posts";
import { verifyOwnedMedia } from "../../../lib/media";
import { enforceRateLimit, rejectOversizedBody } from "../../../lib/security";

export async function GET() {
  try {
    const db = getDb();
    const rows = await db.select({
      id: posts.id, title: posts.title, slug: posts.slug, excerpt: posts.excerpt,
      quickRead: posts.quickRead, content: posts.content, externalUrl: posts.externalUrl, coverKey: posts.coverKey, coverAlt: posts.coverAlt, topic: posts.topic,
      language: posts.language, tone: posts.tone, wordCount: posts.wordCount,
      publishedAt: posts.publishedAt, author: users.displayName, handle: users.handle,
    }).from(posts).innerJoin(users, eq(posts.authorId, users.id))
      .where(eq(posts.status, "published")).orderBy(desc(posts.publishedAt)).limit(40);
    return Response.json({ posts: rows });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load posts" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
    const throttle = await enforceRateLimit(request, { bucket: "post-create", limit: 20, windowSeconds: 600, identity: user.id });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 131_072);
    if (oversized) return oversized;
    const payload = await request.json() as Record<string, unknown>;
    const title = cleanText(payload.title, 180);
    const content = cleanText(payload.content, 50000);
    const excerpt = cleanText(payload.excerpt, 320);
    const quickRead = cleanText(payload.quickRead, 1600);
    const tags = normalizeTags(payload.tags);
    const status = payload.status === "published" ? "published" : "draft";
    const coverKey = typeof payload.coverKey === "string" && payload.coverKey ? await verifyOwnedMedia(user.id, payload.coverKey, "cover") : null;
    const coverAlt = cleanText(payload.coverAlt, 240);
    if (!title) return Response.json({ error: "Title is required" }, { status: 400 });
    if (status === "published" && content.length < 80) return Response.json({ error: "Add at least 80 characters before publishing" }, { status: 400 });
    if (status === "published" && coverKey && coverAlt.length < 3) return Response.json({ error: "Add alt text that describes your cover image" }, { status: 400 });

    const now = new Date().toISOString();
    const post = {
      id: crypto.randomUUID(), authorId: user.id, title, slug: makeSlug(title),
      excerpt: excerpt || quickRead.slice(0, 280) || content.slice(0, 280),
      quickRead: quickRead || excerpt || content.slice(0, 650), content, externalUrl: cleanExternalUrl(payload.externalUrl), coverKey, coverAlt,
      topic: cleanText(payload.topic, 60) || "Ideas", tags: tags.display, tagSlugs: tags.encoded, language: payload.language === "hi" ? "hi" : "en",
      tone: ["sunset", "blue", "lime", "rose", "violet"].includes(String(payload.tone)) ? String(payload.tone) : "violet",
      status, wordCount: countWords(content), publishedAt: status === "published" ? now : null,
      createdAt: now, updatedAt: now,
    } as const;
    const db = getDb();
    await db.insert(posts).values(post);
    await db.insert(postRevisions).values({
      id: crypto.randomUUID(), postId: post.id, authorId: user.id,
      snapshot: JSON.stringify({ title: post.title, excerpt: post.excerpt, quickRead: post.quickRead, content: post.content, externalUrl: post.externalUrl || "", coverKey: post.coverKey || "", coverAlt: post.coverAlt, topic: post.topic, tags: post.tags, language: post.language, tone: post.tone }),
      reason: status === "published" ? "publish" : payload.saveReason === "autosave" ? "autosave" : "manual",
    });
    return Response.json({ post }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to save post" }, { status: 500 });
  }
}
