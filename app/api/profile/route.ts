import { and, eq, ne } from "drizzle-orm";
import { getDb } from "../../../db";
import { users } from "../../../db/schema";
import { requireApiUser } from "../../../lib/current-user";
import { cleanExternalUrl, cleanText } from "../../../lib/posts";
import { verifyOwnedMedia } from "../../../lib/media";
import { enforceRateLimit, rejectOversizedBody } from "../../../lib/security";

export async function PATCH(request: Request) {
  try {
    const user = await requireApiUser();
    if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
    const throttle = await enforceRateLimit(request, { bucket: "profile-update", limit: 20, windowSeconds: 3600, identity: user.id });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 32_768);
    if (oversized) return oversized;
    const payload = await request.json() as Record<string, unknown>;
    const displayName = cleanText(payload.displayName, 60);
    const handle = cleanText(payload.handle, 30).toLowerCase().replace(/^@/, "");
    const bio = cleanText(payload.bio, 320);
    if (displayName.length < 2) return Response.json({ error: "Display name must contain at least 2 characters" }, { status: 400 });
    if (!/^[a-z0-9][a-z0-9-]{2,29}$/.test(handle)) return Response.json({ error: "Handle must be 3–30 letters, numbers or hyphens" }, { status: 400 });
    if (bio.length < 12) return Response.json({ error: "Tell readers a little more about yourself" }, { status: 400 });
    const db = getDb();
    const taken = await db.select({ id: users.id }).from(users).where(and(eq(users.handle, handle), ne(users.id, user.id))).limit(1);
    if (taken[0]) return Response.json({ error: "That handle is already taken" }, { status: 409 });
    const avatarKey = typeof payload.avatarKey === "string" && payload.avatarKey ? await verifyOwnedMedia(user.id, payload.avatarKey, "avatar") : null;
    const update = {
      displayName, handle, bio,
      avatarKey,
      websiteUrl: cleanExternalUrl(payload.websiteUrl),
      xUrl: cleanExternalUrl(payload.xUrl),
      linkedinUrl: cleanExternalUrl(payload.linkedinUrl),
      supportUrl: cleanExternalUrl(payload.supportUrl),
      supportLabel: cleanText(payload.supportLabel, 40) || "Support my work",
      preferredLanguage: payload.preferredLanguage === "hi" ? "hi" : "en",
      onboardingComplete: true,
      updatedAt: new Date().toISOString(),
    } as const;
    await db.update(users).set(update).where(eq(users.id, user.id));
    return Response.json({ profile: { ...user, ...update } });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to update profile" }, { status: 500 });
  }
}
