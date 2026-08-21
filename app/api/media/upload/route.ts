import { env } from "cloudflare:workers";
import { getDb } from "../../../../db";
import { mediaAssets } from "../../../../db/schema";
import { requireApiUser } from "../../../../lib/current-user";
import { mediaUrl } from "../../../../lib/media";
import { enforceRateLimit, rejectOversizedBody } from "../../../../lib/security";

const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  try {
    const user = await requireApiUser();
    if (!user) return Response.json({ error: "Sign in required" }, { status: 401 });
    const throttle = await enforceRateLimit(request, { bucket: "media-upload", limit: 10, windowSeconds: 600, identity: user.id });
    if (throttle) return throttle;
    const oversized = rejectOversizedBody(request, 6 * 1024 * 1024);
    if (oversized) return oversized;
    const form = await request.formData();
    const file = form.get("file");
    const purpose = form.get("purpose") === "avatar" ? "avatar" : form.get("purpose") === "cover" ? "cover" : null;
    if (!(file instanceof File) || !purpose) return Response.json({ error: "Choose a valid image" }, { status: 400 });
    if (!allowedTypes.has(file.type)) return Response.json({ error: "Use a JPG, PNG or WebP image" }, { status: 400 });
    const limit = purpose === "avatar" ? 2 * 1024 * 1024 : 5 * 1024 * 1024;
    if (!file.size || file.size > limit) return Response.json({ error: `Compressed ${purpose} image must be under ${purpose === "avatar" ? "2" : "5"} MB` }, { status: 400 });
    if (!env.BUCKET) return Response.json({ error: "Media storage is unavailable" }, { status: 503 });

    const id = crypto.randomUUID();
    const extension = file.type === "image/webp" ? "webp" : file.type === "image/png" ? "png" : "jpg";
    const objectKey = `${user.id}/${purpose}/${id}.${extension}`;
    await env.BUCKET.put(objectKey, await file.arrayBuffer(), {
      httpMetadata: { contentType: file.type, cacheControl: "public, max-age=31536000, immutable" },
      customMetadata: { ownerId: user.id, purpose },
    });
    await getDb().insert(mediaAssets).values({ id, ownerId: user.id, objectKey, purpose, contentType: file.type, sizeBytes: file.size });
    return Response.json({ asset: { key: objectKey, url: mediaUrl(objectKey), contentType: file.type, size: file.size } }, { status: 201 });
  } catch (error) {
    return Response.json({ error: error instanceof Error ? error.message : "Unable to upload image" }, { status: 500 });
  }
}
