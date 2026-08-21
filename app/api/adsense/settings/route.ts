import { eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { adsenseConnections } from "../../../../db/schema";
import { decryptSecret, fetchAdsenseInventory, refreshAccessToken } from "../../../../lib/adsense";
import { requireApiUser } from "../../../../lib/current-user";
import { enforceRateLimit, rejectOversizedBody } from "../../../../lib/security";

export async function PATCH(request: Request) {
  const user = await requireApiUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const oversized = rejectOversizedBody(request, 8_000); if (oversized) return oversized;
  const limited = await enforceRateLimit(request, { bucket: "adsense-settings", limit: 30, windowSeconds: 3600, identity: user.id }); if (limited) return limited;
  const body = await request.json().catch(() => null) as { selectedAdUnitName?: string | null; automaticInsertion?: boolean } | null;
  if (!body || (body.selectedAdUnitName !== null && typeof body.selectedAdUnitName !== "string") || typeof body.automaticInsertion !== "boolean") {
    return Response.json({ error: "Invalid AdSense settings." }, { status: 400 });
  }
  const connection = (await getDb().select().from(adsenseConnections).where(eq(adsenseConnections.userId, user.id)).limit(1))[0];
  if (!connection) return Response.json({ error: "Connect AdSense first." }, { status: 404 });
  try {
    const accessToken = await refreshAccessToken(await decryptSecret(connection.encryptedRefreshToken));
    const inventory = await fetchAdsenseInventory(accessToken);
    const selected = inventory.adUnits.find((unit) => unit.name === body.selectedAdUnitName) || null;
    if (body.selectedAdUnitName && !selected) return Response.json({ error: "Select an active ad unit from your connected AdSense account." }, { status: 400 });
    const canEnable = inventory.account?.state === "READY" && inventory.adClient?.state === "READY" && Boolean(selected);
    if (body.automaticInsertion && !canEnable) return Response.json({ error: "Automatic ads require a ready AdSense account, ready ad client and active ad unit." }, { status: 400 });
    await getDb().update(adsenseConnections).set({
      selectedAdUnitName: selected?.name || null,
      selectedAdUnitDisplayName: selected?.displayName || null,
      automaticInsertion: body.automaticInsertion && canEnable,
      updatedAt: new Date().toISOString(),
    }).where(eq(adsenseConnections.userId, user.id));
    return Response.json({ saved: true });
  } catch {
    return Response.json({ error: "Unable to verify this ad unit with Google." }, { status: 502 });
  }
}
