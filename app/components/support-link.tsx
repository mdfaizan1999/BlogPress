"use client";

export default function SupportLink({ authorId, url, label, source, postId, className = "" }: { authorId: string; url: string; label: string; source: "profile" | "article" | "swipe"; postId?: string; className?: string }) {
  return <a className={`support-creator-link ${className}`.trim()} href={url} target="_blank" rel="sponsored noopener noreferrer" onClick={() => fetch("/api/support-clicks", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ authorId, postId, source }) }).catch(() => undefined)}><span>♥</span>{label}<b>↗</b></a>;
}
