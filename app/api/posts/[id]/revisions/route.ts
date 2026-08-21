import { and, desc, eq } from "drizzle-orm";
import { getDb } from "../../../../../db";
import { postRevisions, posts } from "../../../../../db/schema";
import { requireApiUser } from "../../../../../lib/current-user";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireApiUser();
    if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
    const { id } = await params;
    const db = getDb();
    const owned = (await db.select({ id: posts.id }).from(posts).where(and(eq(posts.id, id), eq(posts.authorId, user.id))).limit(1))[0];
    if (!owned) return Response.json({ error: "Post not found" }, { status: 404 });
    const rows = await db.select({ id: postRevisions.id, snapshot: postRevisions.snapshot, reason: postRevisions.reason, createdAt: postRevisions.createdAt })
      .from(postRevisions).where(and(eq(postRevisions.postId, id), eq(postRevisions.authorId, user.id))).orderBy(desc(postRevisions.createdAt)).limit(30);
    return Response.json({ revisions: rows.map((row) => ({ ...row, snapshot: JSON.parse(row.snapshot) })) });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to load revision history" }, { status: 500 });
  }
}
