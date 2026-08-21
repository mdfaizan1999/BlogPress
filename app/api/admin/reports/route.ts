import { desc, eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { comments, posts, reports, users } from "../../../../db/schema";
import { requireApiUser } from "../../../../lib/current-user";
import { enforceRateLimit, rejectOversizedBody } from "../../../../lib/security";

async function requireAdmin() {
  const user = await requireApiUser();
  if (!user) return { error: Response.json({ error: "Sign in required" }, { status: 401 }) };
  if (user.role !== "admin") return { error: Response.json({ error: "Admin access required" }, { status: 403 }) };
  return { user };
}

export async function GET() {
  try {
    const access = await requireAdmin();
    if ("error" in access) return access.error;
    const rows = await getDb().select({
      id: reports.id, reason: reports.reason, details: reports.details, status: reports.status, createdAt: reports.createdAt,
      postId: reports.postId, postTitle: posts.title, postStatus: posts.status,
      commentId: reports.commentId, commentBody: comments.body, commentStatus: comments.status,
      reporterName: users.displayName, reporterHandle: users.handle,
    }).from(reports).innerJoin(users, eq(reports.reporterId, users.id)).leftJoin(posts, eq(reports.postId, posts.id))
      .leftJoin(comments, eq(reports.commentId, comments.id)).orderBy(desc(reports.createdAt)).limit(200);
    return Response.json({ reports: rows });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load reports" }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const access = await requireAdmin();
    if ("error" in access) return access.error;
    const throttle = await enforceRateLimit(request, { bucket: "admin-moderation", limit: 60, windowSeconds: 60, identity: access.user.id });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 8_192);
    if (oversized) return oversized;
    const payload = await request.json() as { reportId?: string; action?: "dismiss" | "reopen" | "hide_target" };
    if (!payload.reportId || !["dismiss", "reopen", "hide_target"].includes(String(payload.action))) return Response.json({ error: "Invalid moderation action" }, { status: 400 });
    const db = getDb();
    const item = (await db.select().from(reports).where(eq(reports.id, payload.reportId)).limit(1))[0];
    if (!item) return Response.json({ error: "Report not found" }, { status: 404 });
    if (payload.action === "hide_target") {
      if (item.commentId) await db.update(comments).set({ status: "hidden" }).where(eq(comments.id, item.commentId));
      else if (item.postId) await db.update(posts).set({ status: "archived", updatedAt: new Date().toISOString() }).where(eq(posts.id, item.postId));
      await db.update(reports).set({ status: "reviewed" }).where(eq(reports.id, item.id));
      return Response.json({ id: item.id, status: "reviewed", targetStatus: item.commentId ? "hidden" : "archived" });
    }
    const status = payload.action === "dismiss" ? "dismissed" : "open";
    await db.update(reports).set({ status }).where(eq(reports.id, item.id));
    return Response.json({ id: item.id, status });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to update report" }, { status: 500 });
  }
}
