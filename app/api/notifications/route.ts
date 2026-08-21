import { and, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "../../../db";
import { comments, notifications, posts, users } from "../../../db/schema";
import { requireApiUser } from "../../../lib/current-user";
import { mediaUrl } from "../../../lib/media";
import { enforceRateLimit } from "../../../lib/security";

export async function GET() {
  try {
    const viewer = await requireApiUser();
    if (!viewer) return Response.json({ error: "Sign in required" }, { status: 401 });
    const rows = await getDb().select({
      id: notifications.id, type: notifications.type, readAt: notifications.readAt, createdAt: notifications.createdAt,
      actorName: users.displayName, actorHandle: users.handle, actorAvatarKey: users.avatarKey,
      postTitle: posts.title, postSlug: posts.slug, commentBody: comments.body,
    }).from(notifications).innerJoin(users, eq(notifications.actorId, users.id))
      .leftJoin(posts, eq(notifications.postId, posts.id)).leftJoin(comments, eq(notifications.commentId, comments.id))
      .where(eq(notifications.recipientId, viewer.id)).orderBy(desc(notifications.createdAt)).limit(50);
    return Response.json({ notifications: rows.map((item) => ({
      ...item, actorAvatarUrl: mediaUrl(item.actorAvatarKey),
      href: item.type === "follow" ? `/@${item.actorHandle}` : item.postSlug ? `/@${viewer.handle}/${item.postSlug}` : "/dashboard",
    })), unread: rows.filter((item) => !item.readAt).length });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load notifications" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const viewer = await requireApiUser();
    if (!viewer) return Response.json({ error: "Sign in required" }, { status: 401 });
    const throttle = await enforceRateLimit(request, { bucket: "notifications-read", limit: 30, windowSeconds: 60, identity: viewer.id });
    if (throttle) return throttle;
    await getDb().update(notifications).set({ readAt: new Date().toISOString() }).where(and(eq(notifications.recipientId, viewer.id), isNull(notifications.readAt)));
    return Response.json({ unread: 0 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to update notifications" }, { status: 500 });
  }
}
