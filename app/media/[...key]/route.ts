import { env } from "cloudflare:workers";

export async function GET(_request: Request, { params }: { params: Promise<{ key: string[] }> }) {
  const parts = (await params).key;
  if (!parts?.length || parts.some((part) => !part || part === "." || part === "..")) return new Response("Not found", { status: 404 });
  const objectKey = parts.map(decodeURIComponent).join("/");
  const object = await env.BUCKET?.get(objectKey);
  if (!object) return new Response("Not found", { status: 404 });
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  headers.set("cache-control", "public, max-age=31536000, immutable");
  headers.set("x-content-type-options", "nosniff");
  return new Response(object.body, { headers });
}
