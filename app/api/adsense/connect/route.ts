import { NextResponse } from "next/server";
import { requireApiUser } from "../../../../lib/current-user";
import { enforceRateLimit } from "../../../../lib/security";
import { ADSENSE_OAUTH_COOKIE, googleAuthorizationUrl, pkceChallenge, randomOAuthValue, sealOAuthState } from "../../../../lib/adsense";

export async function GET(request: Request) {
  const user = await requireApiUser();
  if (!user) return NextResponse.redirect(new URL("/signin-with-chatgpt?return_to=%2Fdashboard", request.url));
  const limited = await enforceRateLimit(request, { bucket: "adsense-connect", limit: 10, windowSeconds: 3600, identity: user.id });
  if (limited) return limited;

  try {
    const state = randomOAuthValue();
    const verifier = randomOAuthValue(48);
    const sealedState = await sealOAuthState({ state, verifier, userId: user.id, expiresAt: Date.now() + 10 * 60 * 1000 });
    const response = NextResponse.redirect(await googleAuthorizationUrl(request, state, await pkceChallenge(verifier)));
    response.cookies.set(ADSENSE_OAUTH_COOKIE, sealedState, {
      httpOnly: true,
      secure: true,
      sameSite: "lax",
      path: "/api/adsense/callback",
      maxAge: 600,
    });
    response.headers.set("Cache-Control", "no-store");
    return response;
  } catch {
    return NextResponse.redirect(new URL("/dashboard?adsense=setup_required", request.url));
  }
}
