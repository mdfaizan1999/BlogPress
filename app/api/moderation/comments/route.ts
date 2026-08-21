import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { comments, posts, users } from "../../../../db/schema";
import { requireApiUser } from "../../../../lib/current-user";
import { enforceRateLimit, rejectOversizedBody } from "../../../../lib/security";

export async function GET() {
  try {
    const creator = await requireApiUser();
    if (!creator) return Response.json({ error: "Sign in required" }, { status: 401 });
    const rows = await getDb().select({
      id: comments.id, body: comments.body, status: comments.status, createdAt: comments.createdAt,
      postId: posts.id, postTitle: posts.title, readerName: users.displayName, readerHandle: users.handle,
    }).from(comments).innerJoin(posts, eq(comments.postId, posts.id)).innerJoin(users, eq(comments.userId, users.id))
      .where(eq(posts.authorId, creator.id)).orderBy(desc(comments.createdAt)).limit(100);
    return Response.json({ comments: rows });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load moderation queue" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const creator = await requireApiUser();
    if (!creator) return Response.json({ error: "Sign in required" }, { status: 401 });
    const throttle = await enforceRateLimit(request, { bucket: "creator-moderation", limit: 60, windowSeconds: 60, identity: creator.id });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 8_192);
    if (oversized) return oversized;
    const payload = await request.json() as { commentId?: string; status?: "visible" | "hidden" };
    if (!payload.commentId || !["visible", "hidden"].includes(String(payload.status))) return Response.json({ error: "Invalid moderation action" }, { status: 400 });
    const db = getDb();
    const owned = (await db.select({ id: comments.id }).from(comments).innerJoin(posts, eq(comments.postId, posts.id))
      .where(and(eq(comments.id, payload.commentId), eq(posts.authorId, creator.id))).limit(1))[0];
    if (!owned) return Response.json({ error: "Comment not found" }, { status: 404 });
    await db.update(comments).set({ status: payload.status! }).where(eq(comments.id, payload.commentId));
    return Response.json({ id: payload.commentId, status: payload.status });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to moderate comment" }, { status: 500 });
  }
}
