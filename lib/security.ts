import { env } from "cloudflare:workers";

type RateLimitOptions = {
  bucket: string;
  limit: number;
  windowSeconds: number;
  identity?: string;
};

async function hashIdentity(value: string) {
  const bytes = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

export async function enforceRateLimit(request: Request, options: RateLimitOptions): Promise<Response | null> {
  try {
    if (!env.DB) return null;
    const rawIdentity = options.identity || request.headers.get("oai-authenticated-user-email") || request.headers.get("cf-connecting-ip") || "anonymous";
    const identity = await hashIdentity(`${options.bucket}:${rawIdentity}`);
    const windowMs = options.windowSeconds * 1000;
    const now = Date.now();
    const windowStart = Math.floor(now / windowMs) * windowMs;
    const key = `${options.bucket}:${windowStart}:${identity}`;
    await env.DB.prepare(
      "INSERT INTO api_rate_limits (key, bucket, window_start, hits) VALUES (?, ?, ?, 1) ON CONFLICT(key) DO UPDATE SET hits = hits + 1",
    ).bind(key, options.bucket, windowStart).run();
    const row = await env.DB.prepare("SELECT hits FROM api_rate_limits WHERE key = ?").bind(key).first<{ hits: number }>();
    const hits = Number(row?.hits || 1);
    if (hits <= options.limit) return null;
    await env.DB.prepare("DELETE FROM api_rate_limits WHERE window_start < ?").bind(now - 86400000).run();
    const retryAfter = Math.max(1, Math.ceil((windowStart + windowMs - now) / 1000));
    return Response.json({ error: "Too many requests. Please wait and try again." }, {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "RateLimit-Limit": String(options.limit),
        "RateLimit-Remaining": "0",
        "RateLimit-Reset": String(Math.ceil((windowStart + windowMs) / 1000)),
      },
    });
  } catch {
    return null;
  }
}

export function rejectOversizedBody(request: Request, maxBytes: number): Response | null {
  const declaredSize = Number(request.headers.get("content-length") || 0);
  if (!Number.isFinite(declaredSize) || declaredSize <= maxBytes) return null;
  return Response.json({ error: "Request body is too large." }, { status: 413 });
}
