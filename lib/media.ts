import { and, eq } from "drizzle-orm";
import { getDb } from "../db";
import { mediaAssets } from "../db/schema";

export function mediaUrl(objectKey: string | null | undefined) {
  return objectKey ? `/media/${objectKey.split("/").map(encodeURIComponent).join("/")}` : null;
}

export async function verifyOwnedMedia(ownerId: string, objectKey: string | null, purpose: "avatar" | "cover") {
  if (!objectKey) return null;
  const asset = await getDb().select({ objectKey: mediaAssets.objectKey }).from(mediaAssets)
    .where(and(eq(mediaAssets.ownerId, ownerId), eq(mediaAssets.objectKey, objectKey), eq(mediaAssets.purpose, purpose))).limit(1);
  if (!asset[0]) throw new Error("Uploaded image is unavailable or does not belong to this account");
  return asset[0].objectKey;
}
