"use client";

import { useEffect, useMemo, useState } from "react";

type ModeratedComment = { id: string; body: string; status: "visible" | "hidden"; createdAt: string; postId: string; postTitle: string; readerName: string; readerHandle: string };

export default function ModerationInbox() {
  const [items, setItems] = useState<ModeratedComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { fetch("/api/moderation/comments").then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); setItems(data.comments || []); }).catch(() => setError("Moderation queue could not load.")).finally(() => setLoading(false)); }, []);
  const counts = useMemo(() => ({ visible: items.filter((item) => item.status === "visible").length, hidden: items.filter((item) => item.status === "hidden").length }), [items]);
  async function changeStatus(item: ModeratedComment) {
    const status = item.status === "visible" ? "hidden" : "visible"; setBusyId(item.id); setError("");
    const response = await fetch("/api/moderation/comments", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ commentId: item.id, status }) });
    const data = await response.json(); setBusyId("");
    if (!response.ok) { setError(data.error || "Comment could not be updated."); return; }
    setItems((current) => current.map((comment) => comment.id === item.id ? { ...comment, status } : comment));
  }
  return <section className="moderation-workspace" id="moderation">
    <div className="moderation-heading"><div><span>COMMUNITY SAFETY</span><h2>Comment moderation</h2></div><div><b>{counts.visible}</b> visible <b>{counts.hidden}</b> hidden</div></div>
    {error && <p className="moderation-error">{error}</p>}
    {loading ? <div className="moderation-empty">Loading reader comments…</div> : items.length ? <div className="moderation-list">{items.map((item) => <article className={item.status === "hidden" ? "hidden" : ""} key={item.id}><span>{item.readerName.slice(0, 1).toUpperCase()}</span><div><header><strong>{item.readerName}</strong><small>@{item.readerHandle} · {new Date(item.createdAt).toLocaleDateString("en-IN")}</small></header><p>{item.body}</p><small>On “{item.postTitle}”</small></div><button disabled={busyId === item.id} onClick={() => changeStatus(item)}>{busyId === item.id ? "Updating…" : item.status === "visible" ? "Hide" : "Restore"}</button></article>)}</div> : <div className="moderation-empty"><b>No comments to review yet.</b><span>Reader comments on your stories will appear here.</span></div>}
  </section>;
}
