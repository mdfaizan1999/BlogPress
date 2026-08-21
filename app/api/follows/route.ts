import { and, count, eq } from "drizzle-orm";
import { getDb } from "../../../db";
import { follows, notifications, users } from "../../../db/schema";
import { getChatGPTUser } from "../../chatgpt-auth";
import { requireApiUser } from "../../../lib/current-user";
import { enforceRateLimit, rejectOversizedBody } from "../../../lib/security";

export async function GET(request: Request) {
  const authorId = new URL(request.url).searchParams.get("authorId");
  if (!authorId) return Response.json({ error: "Author required" }, { status: 400 });
  try {
    const db = getDb();
    const total = (await db.select({ value: count() }).from(follows).where(eq(follows.authorId, authorId)))[0]?.value ?? 0;
    let following = false;
    const identity = await getChatGPTUser();
    if (identity) {
      const viewer = (await db.select({ id: users.id }).from(users).where(eq(users.email, identity.email)).limit(1))[0];
      if (viewer) following = Boolean((await db.select({ id: follows.id }).from(follows).where(and(eq(follows.followerId, viewer.id), eq(follows.authorId, authorId))).limit(1))[0]);
    }
    return Response.json({ following, followers: total });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load follow status" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const viewer = await requireApiUser();
    if (!viewer) return Response.json({ error: "Sign in required" }, { status: 401 });
    const throttle = await enforceRateLimit(request, { bucket: "follows", limit: 30, windowSeconds: 60, identity: viewer.id });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 8_192);
    if (oversized) return oversized;
    const { authorId } = await request.json() as { authorId?: string };
    if (!authorId || authorId === viewer.id) return Response.json({ error: "Invalid author" }, { status: 400 });
    const db = getDb();
    const author = (await db.select({ id: users.id }).from(users).where(eq(users.id, authorId)).limit(1))[0];
    if (!author) return Response.json({ error: "Author not found" }, { status: 404 });
    const existing = (await db.select({ id: follows.id }).from(follows).where(and(eq(follows.followerId, viewer.id), eq(follows.authorId, authorId))).limit(1))[0];
    if (existing) {
      await db.delete(follows).where(eq(follows.id, existing.id));
      await db.delete(notifications).where(and(eq(notifications.recipientId, authorId), eq(notifications.actorId, viewer.id), eq(notifications.type, "follow")));
    } else {
      await db.insert(follows).values({ id: crypto.randomUUID(), followerId: viewer.id, authorId });
      await db.insert(notifications).values({ id: crypto.randomUUID(), recipientId: authorId, actorId: viewer.id, type: "follow" });
    }
    const followers = (await db.select({ value: count() }).from(follows).where(eq(follows.authorId, authorId)))[0]?.value ?? 0;
    return Response.json({ following: !existing, followers });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to follow author" }, { status: 500 });
  }
}
