import { and, eq } from "drizzle-orm";
import { getChatGPTUser } from "../../chatgpt-auth";
import { getDb } from "../../../db";
import { posts, supportClicks, users } from "../../../db/schema";
import { enforceRateLimit, rejectOversizedBody } from "../../../lib/security";

export async function POST(request: Request) {
  try {
    const throttle = await enforceRateLimit(request, { bucket: "support-clicks", limit: 30, windowSeconds: 60 });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 8_192);
    if (oversized) return oversized;
    const payload = await request.json() as { authorId?: string; postId?: string; source?: "profile" | "article" | "swipe" };
    if (!payload.authorId || !["profile", "article", "swipe"].includes(String(payload.source))) return Response.json({ accepted: false }, { status: 400 });
    const db = getDb();
    const author = (await db.select({ id: users.id, supportUrl: users.supportUrl }).from(users).where(eq(users.id, payload.authorId)).limit(1))[0];
    if (!author?.supportUrl) return Response.json({ accepted: false }, { status: 404 });
    let postId: string | null = null;
    if (payload.postId) {
      const post = (await db.select({ id: posts.id }).from(posts).where(and(eq(posts.id, payload.postId), eq(posts.authorId, author.id), eq(posts.status, "published"))).limit(1))[0];
      if (!post) return Response.json({ accepted: false }, { status: 404 });
      postId = post.id;
    }
    const identity = await getChatGPTUser();
    const userId = identity ? (await db.select({ id: users.id }).from(users).where(eq(users.email, identity.email)).limit(1))[0]?.id ?? null : null;
    await db.insert(supportClicks).values({ id: crypto.randomUUID(), authorId: author.id, userId, postId, source: payload.source! });
    return Response.json({ accepted: true }, { status: 202 });
  } catch { return Response.json({ accepted: false }, { status: 202 }); }
}
