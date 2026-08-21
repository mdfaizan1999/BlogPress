import { and, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { comments, posts, reports } from "../../../db/schema";
import { requireApiUser } from "../../../lib/current-user";
import { enforceRateLimit, rejectOversizedBody } from "../../../lib/security";

export async function POST(request: Request) {
  try {
    const viewer = await requireApiUser();
    if (!viewer) return Response.json({ error: "Sign in required" }, { status: 401 });
    const throttle = await enforceRateLimit(request, { bucket: "reports", limit: 6, windowSeconds: 3600, identity: viewer.id });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 16_384);
    if (oversized) return oversized;
    const payload = await request.json() as { postId?: string; commentId?: string; reason?: string; details?: string };
    const reasons = ["spam", "harassment", "misinformation", "copyright", "other"] as const;
    if (!reasons.includes(payload.reason as typeof reasons[number]) || (!payload.postId && !payload.commentId)) return Response.json({ error: "Choose a report reason" }, { status: 400 });
    const db = getDb();
    let postId = payload.postId || null;
    if (payload.commentId) {
      const comment = (await db.select({ postId: comments.postId }).from(comments).where(eq(comments.id, payload.commentId)).limit(1))[0];
      if (!comment) return Response.json({ error: "Comment not found" }, { status: 404 });
      postId = comment.postId;
    }
    const post = (await db.select({ id: posts.id }).from(posts).where(and(eq(posts.id, postId!), eq(posts.status, "published"))).limit(1))[0];
    if (!post) return Response.json({ error: "Story not found" }, { status: 404 });
    await db.insert(reports).values({ id: crypto.randomUUID(), reporterId: viewer.id, postId, commentId: payload.commentId || null, reason: payload.reason as typeof reasons[number], details: String(payload.details || "").trim().slice(0, 1000) });
    return Response.json({ submitted: true }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to submit report" }, { status: 500 });
  }
}
