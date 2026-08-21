"use client";

import { useEffect, useMemo, useState } from "react";

type ReportItem = {
  id: string; reason: string; details: string; status: "open" | "reviewed" | "dismissed"; createdAt: string;
  postId: string | null; postTitle: string | null; postStatus: string | null; commentId: string | null; commentBody: string | null;
  commentStatus: string | null; reporterName: string; reporterHandle: string;
};

const labels: Record<string, string> = { spam: "Spam", harassment: "Harassment", misinformation: "Misinformation", copyright: "Copyright", other: "Other" };

export default function AdminReportQueue() {
  const [items, setItems] = useState<ReportItem[]>([]);
  const [filter, setFilter] = useState<"open" | "reviewed" | "dismissed" | "all">("open");
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState("");
  const [error, setError] = useState("");
  useEffect(() => { fetch("/api/admin/reports").then(async (response) => { const data = await response.json(); if (!response.ok) throw new Error(data.error); setItems(data.reports || []); }).catch((reason) => setError(reason instanceof Error ? reason.message : "Reports could not load.")).finally(() => setLoading(false)); }, []);
  const counts = useMemo(() => ({ open: items.filter((item) => item.status === "open").length, reviewed: items.filter((item) => item.status === "reviewed").length, dismissed: items.filter((item) => item.status === "dismissed").length }), [items]);
  const visible = filter === "all" ? items : items.filter((item) => item.status === filter);
  async function act(item: ReportItem, action: "dismiss" | "reopen" | "hide_target") {
    setBusyId(item.id); setError("");
    const response = await fetch("/api/admin/reports", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ reportId: item.id, action }) });
    const data = await response.json(); setBusyId("");
    if (!response.ok) { setError(data.error || "Report could not be updated."); return; }
    setItems((current) => current.map((report) => report.id === item.id ? { ...report, status: data.status, ...(item.commentId ? { commentStatus: data.targetStatus || report.commentStatus } : { postStatus: data.targetStatus || report.postStatus }) } : report));
  }
  return <>
    <section className="admin-report-summary"><article><span>OPEN REPORTS</span><strong>{counts.open}</strong><small>Need a decision</small></article><article><span>ACTIONED</span><strong>{counts.reviewed}</strong><small>Content moderated</small></article><article><span>DISMISSED</span><strong>{counts.dismissed}</strong><small>No action required</small></article></section>
    <section className="admin-report-workspace">
      <header><div><span>REPORT QUEUE</span><h2>Community review</h2></div><nav>{(["open", "reviewed", "dismissed", "all"] as const).map((value) => <button key={value} className={filter === value ? "active" : ""} onClick={() => setFilter(value)}>{value} {value !== "all" && <b>{counts[value]}</b>}</button>)}</nav></header>
      {error && <p className="admin-report-error">{error}</p>}
      {loading ? <div className="admin-report-empty">Loading reports…</div> : visible.length ? <div className="admin-report-list">{visible.map((item) => <article key={item.id} className={`status-${item.status}`}>
        <div className="report-meta"><span className={`reason reason-${item.reason}`}>{labels[item.reason] || item.reason}</span><small>{new Date(item.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</small><i>{item.commentId ? "Comment" : "Story"}</i></div>
        <div className="report-target"><small>REPORTED CONTENT</small><h3>{item.commentId ? item.commentBody : item.postTitle}</h3>{item.details && <blockquote>“{item.details}”</blockquote>}<p>Reported by <b>{item.reporterName}</b> · @{item.reporterHandle}</p><em>Target: {item.commentId ? item.commentStatus : item.postStatus}</em></div>
        <div className="report-controls">{item.status === "open" ? <><button disabled={busyId === item.id} onClick={() => act(item, "dismiss")}>Dismiss</button><button className="danger" disabled={busyId === item.id} onClick={() => act(item, "hide_target")}>{busyId === item.id ? "Updating…" : item.commentId ? "Hide comment" : "Archive story"}</button></> : <button disabled={busyId === item.id} onClick={() => act(item, "reopen")}>Reopen report</button>}</div>
      </article>)}</div> : <div className="admin-report-empty"><span>✓</span><b>No {filter === "all" ? "" : filter} reports</b><p>This queue is clear.</p></div>}
    </section>
  </>;
}
