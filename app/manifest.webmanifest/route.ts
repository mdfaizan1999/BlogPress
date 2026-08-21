export function GET() {
  return Response.json({
    name: "BlogPress — SwipeRead", short_name: "BlogPress",
    description: "Swipe through thoughtful writing, follow creators and publish your own ideas.",
    start_url: "/swipe", scope: "/", display: "standalone", orientation: "portrait-primary",
    background_color: "#f7f3ed", theme_color: "#7251ed",
    categories: ["books", "education", "news", "social"],
    icons: [{ src: "/favicon.svg", sizes: "any", type: "image/svg+xml", purpose: "any maskable" }],
  }, { headers: { "Content-Type": "application/manifest+json", "Cache-Control": "public, max-age=3600" } });
}
