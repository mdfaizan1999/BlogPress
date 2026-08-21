"use client";

import { useEffect, useState } from "react";

export type RevisionSnapshot = { title: string; excerpt: string; quickRead: string; content: string; externalUrl: string; coverKey: string; coverAlt: string; topic: string; tags?: string; language: string; tone: string };
type Revision = { id: string; reason: "autosave" | "manual" | "publish"; createdAt: string; snapshot: RevisionSnapshot };

export default function VersionHistory({ postId, open, onClose, onRestore }: { postId: string | null; open: boolean; onClose: () => void; onRestore: (snapshot: RevisionSnapshot) => void }) {
  const [items, setItems] = useState<Revision[]>([]);
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!open || !postId) return;
    setLoading(true);
    fetch(`/api/posts/${postId}/revisions`).then((response) => response.json()).then((data) => setItems(data.revisions || [])).finally(() => setLoading(false));
  }, [open, postId]);
  if (!open) return null;
  return <div className="history-backdrop" onMouseDown={onClose} role="presentation"><section className="history-panel" role="dialog" aria-modal="true" aria-label="Version history" onMouseDown={(event) => event.stopPropagation()}><header><div><small>VERSION HISTORY</small><h2>Previous drafts</h2></div><button onClick={onClose}>×</button></header><div className="history-list">{loading ? <div className="history-empty">Loading saved versions…</div> : items.length ? items.map((item) => <article key={item.id}><span className={`history-kind ${item.reason}`}>{item.reason === "publish" ? "Published" : item.reason === "autosave" ? "Autosaved" : "Saved"}</span><div><strong>{item.snapshot.title || "Untitled draft"}</strong><small>{new Date(item.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })} · {item.snapshot.content.trim().split(/\s+/).filter(Boolean).length} words</small><p>{item.snapshot.content.slice(0, 150) || "Empty draft"}</p></div><button onClick={() => { onRestore(item.snapshot); onClose(); }}>Restore</button></article>) : <div className="history-empty">Versions will appear after the first save.</div>}</div></section></div>;
}
