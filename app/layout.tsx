import type { Metadata } from "next";
import "./globals.css";
import PwaRegister from "./components/pwa-register";
import { SITE_URL } from "../lib/site";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "BlogPress — Swipe. Read. Discover.",
  description: "Discover thoughtful writing through SwipeRead, one story at a time.",
  applicationName: "BlogPress",
  manifest: "/manifest.webmanifest",
  alternates: { canonical: "/", types: { "application/rss+xml": "/rss.xml" } },
  keywords: ["open publishing", "blogs", "articles", "writers", "SwipeRead"],
  authors: [{ name: "BlogPress" }],
  category: "publishing",
  openGraph: { title: "BlogPress — SwipeRead", description: "Good ideas deserve your attention.", url: SITE_URL, siteName: "BlogPress", locale: "en_IN", type: "website", images: ["/og.png"] },
  twitter: { card: "summary_large_image", title: "BlogPress — SwipeRead", description: "Good ideas deserve your attention.", images: ["/og.png"] },
  icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
  appleWebApp: { capable: true, title: "BlogPress", statusBarStyle: "black-translucent" },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<PwaRegister /></body></html>;
}
