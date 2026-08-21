import { and, eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { postRevisions, posts } from "../../../../db/schema";
import { requireApiUser } from "../../../../lib/current-user";
import { cleanExternalUrl, cleanText, countWords, normalizeTags } from "../../../../lib/posts";
import { verifyOwnedMedia } from "../../../../lib/media";
import { enforceRateLimit, rejectOversizedBody } from "../../../../lib/security";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
    const throttle = await enforceRateLimit(request, { bucket: "post-update", limit: 180, windowSeconds: 600, identity: user.id });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 131_072);
    if (oversized) return oversized;
    const { id } = await params;
    const db = getDb();
    const owned = await db.select().from(posts).where(and(eq(posts.id, id), eq(posts.authorId, user.id))).limit(1);
    if (!owned[0]) return Response.json({ error: "Post not found" }, { status: 404 });
    const payload = await request.json() as Record<string, unknown>;
    const content = cleanText(payload.content, 50000) || owned[0].content;
    const nextStatus = payload.status === "published" ? "published" : payload.status === "archived" ? "archived" : "draft";
    const coverKey = typeof payload.coverKey === "string" && payload.coverKey ? await verifyOwnedMedia(user.id, payload.coverKey, "cover") : null;
    const coverAlt = cleanText(payload.coverAlt, 240);
    const tags = normalizeTags(payload.tags);
    if (nextStatus === "published" && content.length < 80) return Response.json({ error: "Add at least 80 characters before publishing" }, { status: 400 });
    if (nextStatus === "published" && coverKey && coverAlt.length < 3) return Response.json({ error: "Add alt text that describes your cover image" }, { status: 400 });
    const now = new Date().toISOString();
    const snapshot = JSON.stringify({
      title: owned[0].title, excerpt: owned[0].excerpt, quickRead: owned[0].quickRead, content: owned[0].content,
      externalUrl: owned[0].externalUrl || "", coverKey: owned[0].coverKey || "", coverAlt: owned[0].coverAlt,
      topic: owned[0].topic, tags: owned[0].tags, language: owned[0].language, tone: owned[0].tone,
    });
    const reason = payload.saveReason === "autosave" ? "autosave" : nextStatus === "published" ? "publish" : "manual";
    await db.insert(postRevisions).values({ id: crypto.randomUUID(), postId: id, authorId: user.id, snapshot, reason });
    const update = {
      title: cleanText(payload.title, 180) || owned[0].title,
      excerpt: cleanText(payload.excerpt, 320) || owned[0].excerpt,
      quickRead: cleanText(payload.quickRead, 1600) || owned[0].quickRead,
      content,
      externalUrl: cleanExternalUrl(payload.externalUrl),
      coverKey, coverAlt,
      topic: cleanText(payload.topic, 60) || owned[0].topic, tags: tags.display, tagSlugs: tags.encoded,
      language: payload.language === "hi" ? "hi" : "en",
      tone: ["sunset", "blue", "lime", "rose", "violet"].includes(String(payload.tone)) ? String(payload.tone) : owned[0].tone,
      status: nextStatus, wordCount: countWords(content), updatedAt: now,
      publishedAt: nextStatus === "published" ? (owned[0].publishedAt || now) : owned[0].publishedAt,
    } as const;
    await db.update(posts).set(update).where(eq(posts.id, id));
    return Response.json({ post: { ...owned[0], ...update } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to update post" }, { status: 500 });
  }
}
