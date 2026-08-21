import { NextResponse } from "next/server";
import { getDb } from "../../../../db";
import { adsenseConnections } from "../../../../db/schema";
import { requireApiUser } from "../../../../lib/current-user";
import {
  ADSENSE_OAUTH_COOKIE, ADSENSE_SCOPE, encryptSecret, exchangeAuthorizationCode,
  fetchAdsenseInventory, openOAuthState,
} from "../../../../lib/adsense";

function finish(request: Request, status: string) {
  const response = NextResponse.redirect(new URL(`/dashboard?adsense=${status}`, request.url));
  response.cookies.set(ADSENSE_OAUTH_COOKIE, "", { httpOnly: true, secure: true, sameSite: "lax", path: "/api/adsense/callback", maxAge: 0 });
  response.headers.set("Cache-Control", "no-store");
  return response;
}

export async function GET(request: Request) {
  const user = await requireApiUser();
  if (!user) return finish(request, "signin_required");
  const url = new URL(request.url);
  if (url.searchParams.get("error")) return finish(request, "cancelled");
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const cookie = request.headers.get("cookie")?.split(";").map((item) => item.trim()).find((item) => item.startsWith(`${ADSENSE_OAUTH_COOKIE}=`))?.slice(ADSENSE_OAUTH_COOKIE.length + 1);
  if (!code || !state || !cookie) return finish(request, "invalid_state");

  try {
    const sealed = await openOAuthState(decodeURIComponent(cookie));
    if (sealed.state !== state || sealed.userId !== user.id) return finish(request, "invalid_state");
    const token = await exchangeAuthorizationCode(request, code, sealed.verifier);
    if (!token.refresh_token) return finish(request, "refresh_token_missing");
    const inventory = await fetchAdsenseInventory(token.access_token!);
    if (!inventory.account) return finish(request, "no_account");
    const encryptedRefreshToken = await encryptSecret(token.refresh_token);
    const now = new Date().toISOString();
    const row = {
      userId: user.id,
      encryptedRefreshToken,
      grantedScope: token.scope || ADSENSE_SCOPE,
      accountName: inventory.account.name,
      accountDisplayName: inventory.account.displayName || inventory.account.name,
      accountState: inventory.account.state || "STATE_UNSPECIFIED",
      adClientName: inventory.adClient?.name || null,
      adClientState: inventory.adClient?.state || null,
      selectedAdUnitName: null,
      selectedAdUnitDisplayName: null,
      automaticInsertion: false,
      connectedAt: now,
      lastSyncedAt: now,
      updatedAt: now,
    };
    await getDb().insert(adsenseConnections).values(row).onConflictDoUpdate({
      target: adsenseConnections.userId,
      set: {
        encryptedRefreshToken: row.encryptedRefreshToken,
        grantedScope: row.grantedScope,
        accountName: row.accountName,
        accountDisplayName: row.accountDisplayName,
        accountState: row.accountState,
        adClientName: row.adClientName,
        adClientState: row.adClientState,
        selectedAdUnitName: row.selectedAdUnitName,
        selectedAdUnitDisplayName: row.selectedAdUnitDisplayName,
        automaticInsertion: row.automaticInsertion,
        connectedAt: row.connectedAt,
        lastSyncedAt: row.lastSyncedAt,
        updatedAt: row.updatedAt,
      },
    });
    return finish(request, inventory.account.state === "READY" ? "connected" : "needs_attention");
  } catch {
    return finish(request, "failed");
  }
}
