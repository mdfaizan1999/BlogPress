"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";

type EngagementState = { liked: boolean; bookmarked: boolean; likes: number; comments: number };
type Comment = { id: string; body: string; createdAt: string; displayName: string; handle: string };

export function ReportDialog({ postId, commentId, open, onClose }: { postId: string; commentId?: string; open: boolean; onClose: () => void }) {
  const [reason, setReason] = useState("spam");
  const [details, setDetails] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);
  useEffect(() => { if (open) { setReason("spam"); setDetails(""); setError(""); setSubmitted(false); } }, [open, commentId, postId]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setSending(true); setError("");
    const response = await fetch("/api/reports", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId, commentId, reason, details }) });
    if (response.status === 401) { window.location.href = `/signin-with-chatgpt?return_to=${encodeURIComponent(window.location.pathname)}`; return; }
    const data = await response.json(); setSending(false);
    if (!response.ok) { setError(data.error || "Report could not be submitted."); return; }
    setSubmitted(true);
  }
  if (!open) return null;
  return <div className="report-backdrop" role="presentation" onMouseDown={onClose}>
    <section className="report-dialog" role="dialog" aria-modal="true" aria-label={`Report ${commentId ? "comment" : "story"}`} onMouseDown={(event) => event.stopPropagation()}>
      <header><div><small>KEEP BLOGPRESS USEFUL</small><h2>Report {commentId ? "comment" : "story"}</h2></div><button onClick={onClose} aria-label="Close report">×</button></header>
      {submitted ? <div className="report-success"><span>✓</span><h3>Report received</h3><p>Thank you. The moderation team will review it.</p><button onClick={onClose}>Done</button></div> : <form onSubmit={submit}>
        <label>Reason<select value={reason} onChange={(event) => setReason(event.target.value)}><option value="spam">Spam</option><option value="harassment">Harassment</option><option value="misinformation">Misinformation</option><option value="copyright">Copyright</option><option value="other">Other</option></select></label>
        <label>Details <span>(optional)</span><textarea value={details} onChange={(event) => setDetails(event.target.value)} maxLength={1000} placeholder="Tell us what concerns you…"/></label>
        {error && <p className="report-error">{error}</p>}<div className="report-actions"><button type="button" onClick={onClose}>Cancel</button><button disabled={sending}>{sending ? "Submitting…" : "Submit report"}</button></div>
      </form>}
    </section>
  </div>;
}

export function usePostEngagement(postId?: string) {
  const [state, setState] = useState<EngagementState>({ liked: false, bookmarked: false, likes: 0, comments: 0 });
  const [notice, setNotice] = useState("");
  useEffect(() => {
    if (!postId) return;
    fetch(`/api/interactions?postId=${encodeURIComponent(postId)}`).then((response) => response.ok ? response.json() : null).then((data) => data && setState(data)).catch(() => undefined);
  }, [postId]);
  const toggle = useCallback(async (type: "like" | "bookmark") => {
    if (!postId) return;
    const response = await fetch("/api/interactions", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId, type }) });
    if (response.status === 401) { window.location.href = `/signin-with-chatgpt?return_to=${encodeURIComponent(window.location.pathname)}`; return; }
    const data = await response.json();
    if (!response.ok) { setNotice(data.error || "Please try again"); return; }
    setState((current) => ({ ...current, [type === "like" ? "liked" : "bookmarked"]: data.active, ...(type === "like" ? { likes: data.total } : {}) }));
  }, [postId]);
  return { state, setState, toggle, notice, setNotice };
}

export function CommentsPanel({ postId, open, onClose, onAdded }: { postId: string; open: boolean; onClose: () => void; onAdded?: () => void }) {
  const [items, setItems] = useState<Comment[]>([]);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [reportCommentId, setReportCommentId] = useState<string | null>(null);
  useEffect(() => {
    if (!open) return;
    fetch(`/api/comments?postId=${encodeURIComponent(postId)}`).then((response) => response.json()).then((data) => setItems(data.comments || [])).catch(() => setError("Comments could not load."));
  }, [open, postId]);
  async function submit(event: FormEvent) {
    event.preventDefault(); setError(""); setSending(true);
    const response = await fetch("/api/comments", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId, body }) });
    if (response.status === 401) { window.location.href = `/signin-with-chatgpt?return_to=${encodeURIComponent(window.location.pathname)}`; return; }
    const data = await response.json(); setSending(false);
    if (!response.ok) { setError(data.error || "Comment could not be posted."); return; }
    setItems((current) => [data.comment, ...current]); setBody(""); onAdded?.();
  }
  if (!open) return null;
  return <div className="comments-backdrop" role="presentation" onMouseDown={onClose}>
    <section className="comments-panel" role="dialog" aria-modal="true" aria-label="Story comments" onMouseDown={(event) => event.stopPropagation()}>
      <header><div><small>CONVERSATION</small><h2>Reader comments</h2></div><button onClick={onClose} aria-label="Close comments">×</button></header>
      <form onSubmit={submit}><textarea value={body} onChange={(event) => setBody(event.target.value)} placeholder="Add a thoughtful comment…" maxLength={1000} required/><div><small>{body.length}/1000</small><button disabled={sending || body.trim().length < 2}>{sending ? "Posting…" : "Post comment"}</button></div>{error && <p>{error}</p>}</form>
      <div className="comment-list">{items.length ? items.map((item) => <article key={item.id}><span>{item.displayName.slice(0, 1).toUpperCase()}</span><div><strong>{item.displayName}</strong><small>@{item.handle} · {new Date(item.createdAt).toLocaleDateString()}</small><p>{item.body}</p><button className="comment-report" onClick={() => setReportCommentId(item.id)}>Report</button></div></article>) : <div className="comments-empty"><b>Be the first to respond.</b><span>Start a useful conversation about this story.</span></div>}</div>
    </section>
    <ReportDialog postId={postId} commentId={reportCommentId || undefined} open={Boolean(reportCommentId)} onClose={() => setReportCommentId(null)}/>
  </div>;
}

export function ArticleEngagement({ postId }: { postId?: string }) {
  const { state, setState, toggle, notice } = usePostEngagement(postId);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  if (!postId) return <button aria-label="Copy article link" onClick={() => navigator.clipboard?.writeText(window.location.href)}>↗</button>;
  return <>
    <button className={state.liked ? "selected" : ""} aria-label="Like article" onClick={() => toggle("like")}>♡<small>{state.likes}</small></button>
    <button className={state.bookmarked ? "selected" : ""} aria-label="Bookmark article" onClick={() => toggle("bookmark")}>◇</button>
    <button aria-label="Open comments" onClick={() => setCommentsOpen(true)}>◯<small>{state.comments}</small></button>
    <button aria-label="Share article" onClick={() => navigator.share ? navigator.share({ title: document.title, url: window.location.href }) : navigator.clipboard?.writeText(window.location.href)}>↗</button>
    <button aria-label="Report article" onClick={() => setReportOpen(true)}>!</button>
    {notice && <span className="engagement-notice">{notice}</span>}
    <CommentsPanel postId={postId} open={commentsOpen} onClose={() => setCommentsOpen(false)} onAdded={() => setState((current) => ({ ...current, comments: current.comments + 1 }))}/>
    <ReportDialog postId={postId} open={reportOpen} onClose={() => setReportOpen(false)}/>
  </>;
}

export function FollowButton({ authorId, className = "" }: { authorId: string; className?: string }) {
  const [state, setState] = useState({ following: false, followers: 0 });
  useEffect(() => { fetch(`/api/follows?authorId=${encodeURIComponent(authorId)}`).then((response) => response.json()).then((data) => data.followers !== undefined && setState(data)).catch(() => undefined); }, [authorId]);
  async function toggle() {
    const response = await fetch("/api/follows", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ authorId }) });
    if (response.status === 401) { window.location.href = `/signin-with-chatgpt?return_to=${encodeURIComponent(window.location.pathname)}`; return; }
    if (response.ok) setState(await response.json());
  }
  return <button className={`${className} ${state.following ? "following" : ""}`.trim()} onClick={toggle}>{state.following ? "✓ Following" : "＋ Follow"}{state.followers > 0 && <span>{state.followers.toLocaleString()}</span>}</button>;
}
