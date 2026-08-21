import { eq } from "drizzle-orm";
import { getDb } from "../../../../db";
import { adsenseConnections } from "../../../../db/schema";
import { adsenseConfiguration, decryptSecret, fetchAdsenseInventory, fetchEarningsSummary, refreshAccessToken } from "../../../../lib/adsense";
import { requireApiUser } from "../../../../lib/current-user";
import { enforceRateLimit } from "../../../../lib/security";

export async function GET(request: Request) {
  const user = await requireApiUser();
  if (!user) return Response.json({ error: "Sign in required." }, { status: 401 });
  const configuration = await adsenseConfiguration();
  if (!configuration.configured) return Response.json({ configured: false, connected: false });
  const limited = await enforceRateLimit(request, { bucket: "adsense-status", limit: 60, windowSeconds: 3600, identity: user.id });
  if (limited) return limited;
  const connection = (await getDb().select().from(adsenseConnections).where(eq(adsenseConnections.userId, user.id)).limit(1))[0];
  if (!connection) return Response.json({ ...configuration, connected: false });

  try {
    const accessToken = await refreshAccessToken(await decryptSecret(connection.encryptedRefreshToken));
    const inventory = await fetchAdsenseInventory(accessToken);
    if (!inventory.account) return Response.json({ ...configuration, connected: true, needsReconnect: false, account: null, adUnits: [], earnings: null });
    const selectedStillExists = inventory.adUnits.some((unit) => unit.name === connection.selectedAdUnitName);
    const now = new Date().toISOString();
    await getDb().update(adsenseConnections).set({
      accountName: inventory.account.name,
      accountDisplayName: inventory.account.displayName || inventory.account.name,
      accountState: inventory.account.state || "STATE_UNSPECIFIED",
      adClientName: inventory.adClient?.name || null,
      adClientState: inventory.adClient?.state || null,
      selectedAdUnitName: selectedStillExists ? connection.selectedAdUnitName : null,
      selectedAdUnitDisplayName: selectedStillExists ? connection.selectedAdUnitDisplayName : null,
      automaticInsertion: selectedStillExists ? connection.automaticInsertion : false,
      lastSyncedAt: now,
      updatedAt: now,
    }).where(eq(adsenseConnections.userId, user.id));
    let earnings = null;
    try { earnings = await fetchEarningsSummary(inventory.account.name, accessToken); } catch { /* Status and inventory remain useful if reporting is unavailable. */ }
    return Response.json({
      ...configuration,
      connected: true,
      needsReconnect: false,
      account: { name: inventory.account.name, displayName: inventory.account.displayName, state: inventory.account.state, pendingTasks: inventory.account.pendingTasks || [] },
      adClient: inventory.adClient ? { name: inventory.adClient.name, state: inventory.adClient.state, productCode: inventory.adClient.productCode } : null,
      adUnits: inventory.adUnits.map((unit) => ({ name: unit.name, displayName: unit.displayName || unit.name, type: unit.contentAdsSettings?.type, size: unit.contentAdsSettings?.size })),
      selectedAdUnitName: selectedStillExists ? connection.selectedAdUnitName : null,
      automaticInsertion: selectedStillExists && connection.automaticInsertion,
      earnings,
      lastSyncedAt: now,
    }, { headers: { "Cache-Control": "private, no-store" } });
  } catch {
    return Response.json({ ...configuration, connected: true, needsReconnect: true, error: "Google access expired or was revoked. Reconnect AdSense to continue." }, { status: 401 });
  }
}
