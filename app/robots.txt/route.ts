import { absoluteUrl } from "../../lib/site";

export function GET() {
  const body = `User-agent: *\nAllow: /\nAllow: /llms.txt\nDisallow: /dashboard\nDisallow: /admin/\nDisallow: /onboarding\nDisallow: /api/\nSitemap: ${absoluteUrl("/sitemap.xml")}\n`;
  return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=86400" } });
}
