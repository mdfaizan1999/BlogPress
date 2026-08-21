import { eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { adsenseConnections } from "../../../../db/schema";
import { decryptSecret, revokeGoogleToken } from "../../../../lib/adsense";
import { requireApiUser } from "../../../../lib/current-user";
import { enforceRateLimit } from "../../../../lib/security";

export async function DELETE(request: Request) {
  const user = await requireApiUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const limited = await enforceRateLimit(request, { bucket: "adsense-disconnect", limit: 10, windowSeconds: 3600, identity: user.id }); if (limited) return limited;
  const connection = (await getDb().select().from(adsenseConnections).where(eq(adsenseConnections.userId, user.id)).limit(1))[0];
  if (connection) {
    try { await revokeGoogleToken(await decryptSecret(connection.encryptedRefreshToken)); } catch { /* Local deletion must still complete. */ }
    await getDb().delete(adsenseConnections).where(eq(adsenseConnections.userId, user.id));
  }
  return Response.json({ disconnected: true });
}
