import { and, count, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { comments, interactions, notifications, posts, users } from "../../../db/schema";
import { getChatGPTUser } from "../../chatgpt-auth";
import { requireApiUser } from "../../../lib/current-user";
import { enforceRateLimit, rejectOversizedBody } from "../../../lib/security";

export async function GET(request: Request) {
  const postId = new URL(request.url).searchParams.get("postId");
  if (!postId) return Response.json({ error: "Post required" }, { status: 400 });
  try {
    const db = getDb();
    const [likeRow, commentRow] = await Promise.all([
      db.select({ value: count() }).from(interactions).where(and(eq(interactions.postId, postId), eq(interactions.type, "like"))),
      db.select({ value: count() }).from(comments).where(and(eq(comments.postId, postId), eq(comments.status, "visible"))),
    ]);
    let liked = false;
    let bookmarked = false;
    const identity = await getChatGPTUser();
    if (identity) {
      const user = (await db.select({ id: users.id }).from(users).where(eq(users.email, identity.email)).limit(1))[0];
      if (user) {
        const own = await db.select({ type: interactions.type }).from(interactions).where(and(eq(interactions.userId, user.id), eq(interactions.postId, postId)));
        liked = own.some((item) => item.type === "like");
        bookmarked = own.some((item) => item.type === "bookmark");
      }
    }
    return Response.json({ liked, bookmarked, likes: likeRow[0]?.value ?? 0, comments: commentRow[0]?.value ?? 0 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load interactions" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
    const throttle = await enforceRateLimit(request, { bucket: "interactions", limit: 60, windowSeconds: 60, identity: user.id });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 8_192);
    if (oversized) return oversized;
    const payload = await request.json() as { postId?: string; type?: "like" | "bookmark" };
    if (!payload.postId || !["like", "bookmark"].includes(String(payload.type))) return Response.json({ error: "Invalid interaction" }, { status: 400 });
    const db = getDb();
    const post = await db.select({ id: posts.id, authorId: posts.authorId }).from(posts).where(and(eq(posts.id, payload.postId), eq(posts.status, "published"))).limit(1);
    if (!post[0]) return Response.json({ error: "Post not found" }, { status: 404 });
    const existing = await db.select().from(interactions).where(and(eq(interactions.userId, user.id), eq(interactions.postId, payload.postId), eq(interactions.type, payload.type!))).limit(1);
    if (existing[0]) {
      await db.delete(interactions).where(eq(interactions.id, existing[0].id));
      if (payload.type === "like") await db.delete(notifications).where(and(eq(notifications.recipientId, post[0].authorId), eq(notifications.actorId, user.id), eq(notifications.postId, payload.postId), eq(notifications.type, "like")));
      const total = (await db.select({ value: count() }).from(interactions).where(and(eq(interactions.postId, payload.postId), eq(interactions.type, payload.type!))))[0]?.value ?? 0;
      return Response.json({ active: false, total });
    }
    await db.insert(interactions).values({ id: crypto.randomUUID(), userId: user.id, postId: payload.postId, type: payload.type! });
    if (payload.type === "like" && post[0].authorId !== user.id) await db.insert(notifications).values({ id: crypto.randomUUID(), recipientId: post[0].authorId, actorId: user.id, type: "like", postId: payload.postId });
    const total = (await db.select({ value: count() }).from(interactions).where(and(eq(interactions.postId, payload.postId), eq(interactions.type, payload.type!))))[0]?.value ?? 0;
    return Response.json({ active: true, total });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to save interaction" }, { status: 500 });
  }
}
