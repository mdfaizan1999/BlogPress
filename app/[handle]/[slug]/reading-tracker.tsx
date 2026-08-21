"use client";

import { useEffect, useState } from "react";

export default function ReadingTracker({ postId }: { postId?: string }) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    if (postId) fetch("/api/reading-events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId, eventType: "full_read", progress: 10 }) }).catch(() => undefined);
    let completed = false;
    const onScroll = () => {
      const available = document.documentElement.scrollHeight - window.innerHeight;
      const value = available > 0 ? Math.min(100, Math.round((window.scrollY / available) * 100)) : 100;
      setProgress(value);
      if (postId && value >= 85 && !completed) {
        completed = true;
        fetch("/api/reading-events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId, eventType: "complete", progress: 100 }) }).catch(() => undefined);
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true }); onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, [postId]);
  return <div className="article-progress" style={{ width: `${progress}%` }} aria-hidden="true" />;
}
