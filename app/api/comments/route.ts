import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { comments, notifications, posts, users } from "../../../db/schema";
import { requireApiUser } from "../../../lib/current-user";
import { enforceRateLimit, rejectOversizedBody } from "../../../lib/security";

export async function GET(request: Request) {
  const postId = new URL(request.url).searchParams.get("postId");
  if (!postId) return Response.json({ error: "Post required" }, { status: 400 });
  try {
    const rows = await getDb().select({
      id: comments.id, body: comments.body, createdAt: comments.createdAt,
      displayName: users.displayName, handle: users.handle,
    }).from(comments).innerJoin(users, eq(comments.userId, users.id))
      .where(and(eq(comments.postId, postId), eq(comments.status, "visible")))
      .orderBy(desc(comments.createdAt)).limit(50);
    return Response.json({ comments: rows });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load comments" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
    const throttle = await enforceRateLimit(request, { bucket: "comments", limit: 8, windowSeconds: 60, identity: user.id });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 16_384);
    if (oversized) return oversized;
    const payload = await request.json() as { postId?: string; body?: string };
    const body = payload.body?.trim() ?? "";
    if (!payload.postId || body.length < 2 || body.length > 1000) return Response.json({ error: "Comment must be 2–1000 characters" }, { status: 400 });
    const db = getDb();
    const post = (await db.select({ id: posts.id, authorId: posts.authorId }).from(posts).where(and(eq(posts.id, payload.postId), eq(posts.status, "published"))).limit(1))[0];
    if (!post) return Response.json({ error: "Post not found" }, { status: 404 });
    const item = { id: crypto.randomUUID(), postId: payload.postId, userId: user.id, body };
    await db.insert(comments).values(item);
    if (post.authorId !== user.id) await db.insert(notifications).values({ id: crypto.randomUUID(), recipientId: post.authorId, actorId: user.id, type: "comment", postId: payload.postId, commentId: item.id });
    return Response.json({ comment: { id: item.id, body, createdAt: new Date().toISOString(), displayName: user.displayName, handle: user.handle } }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to add comment" }, { status: 500 });
  }
}
