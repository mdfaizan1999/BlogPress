import { eq } from "drizzle-orm";
import { getChatGPTUser } from "../../chatgpt-auth";
import { getDb } from "../../../db";
import { posts, readingEvents, users } from "../../../db/schema";
import { enforceRateLimit, rejectOversizedBody } from "../../../lib/security";

export async function POST(request: Request) {
  try {
    const throttle = await enforceRateLimit(request, { bucket: "reading-events", limit: 180, windowSeconds: 60 });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 8_192);
    if (oversized) return oversized;
    const payload = await request.json() as { postId?: string; eventType?: "impression" | "full_read" | "complete"; progress?: number };
    if (!payload.postId || !["impression", "full_read", "complete"].includes(String(payload.eventType))) return Response.json({ error: "Invalid event" }, { status: 400 });
    const db = getDb();
    const post = await db.select({ id: posts.id }).from(posts).where(eq(posts.id, payload.postId)).limit(1);
    if (!post[0]) return Response.json({ accepted: false }, { status: 404 });
    const identity = await getChatGPTUser();
    let userId: string | null = null;
    if (identity) userId = (await db.select({ id: users.id }).from(users).where(eq(users.email, identity.email)).limit(1))[0]?.id ?? null;
    await db.insert(readingEvents).values({ id: crypto.randomUUID(), userId, postId: payload.postId, eventType: payload.eventType!, progress: Math.max(0, Math.min(100, Number(payload.progress) || 0)) });
    return Response.json({ accepted: true }, { status: 202 });
  } catch {
    return Response.json({ accepted: false }, { status: 202 });
  }
}
