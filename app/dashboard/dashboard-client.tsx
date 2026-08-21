"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import ImageUploader from "../components/image-uploader";
import VersionHistory, { type RevisionSnapshot } from "../components/version-history";
import ModerationInbox from "../components/moderation-inbox";
import MarkdownEditor from "../components/markdown-editor";

type CreatorPost = {
  id: string; title: string; excerpt: string; quickRead: string; content: string; externalUrl: string | null; coverKey: string | null; coverAlt: string;
  topic: string; tags: string; language: string; tone: string; status: "draft" | "published" | "archived";
  wordCount: number; updatedAt: string; publishedAt: string | null; slug: string;
};
type StoryAnalytics = { impressions: number; fullReads: number; completes: number; likes: number; bookmarks: number; comments: number };
type Analytics = { totals: StoryAnalytics & { followers: number; supportClicks: number }; stories: Record<string, StoryAnalytics> };

const blank = { title: "", excerpt: "", quickRead: "", content: "", externalUrl: "", coverKey: "", coverAlt: "", topic: "Ideas", tags: "", language: "en", tone: "violet" };

export default function DashboardClient({ initialPosts, authorName, initialAnalytics }: { initialPosts: CreatorPost[]; authorName: string; initialAnalytics: Analytics }) {
  const [items, setItems] = useState(initialPosts);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(blank);
  const [panel, setPanel] = useState<"editor" | "preview">("editor");
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [editingStatus, setEditingStatus] = useState<"draft" | "published" | "archived">("draft");
  const [autosaveState, setAutosaveState] = useState("Ready");
  const [historyOpen, setHistoryOpen] = useState(false);
  const lastSaved = useRef(JSON.stringify(blank));
  const published = items.filter((post) => post.status === "published").length;
  const words = useMemo(() => form.content.trim() ? form.content.trim().split(/\s+/).length : 0, [form.content]);
  const completionRate = initialAnalytics.totals.fullReads ? Math.round(initialAnalytics.totals.completes / initialAnalytics.totals.fullReads * 100) : 0;
  const openRate = initialAnalytics.totals.impressions ? Math.round(initialAnalytics.totals.fullReads / initialAnalytics.totals.impressions * 100) : 0;
  const compact = (value: number) => value > 999 ? `${(value / 1000).toFixed(value > 9999 ? 0 : 1)}k` : value.toString();

  const update = (key: keyof typeof blank, value: string) => { setForm((current) => ({ ...current, [key]: value })); setAutosaveState("Unsaved changes"); };
  const startNew = () => { setEditingId(null); setEditingStatus("draft"); setForm(blank); lastSaved.current = JSON.stringify(blank); setAutosaveState("Ready"); setPanel("editor"); setMessage(""); document.querySelector(".editor-workspace")?.scrollIntoView({ behavior: "smooth" }); };
  const edit = (post: CreatorPost) => { const next = { title: post.title, excerpt: post.excerpt, quickRead: post.quickRead, content: post.content, externalUrl: post.externalUrl || "", coverKey: post.coverKey || "", coverAlt: post.coverAlt || "", topic: post.topic, tags: post.tags || "", language: post.language, tone: post.tone }; setEditingId(post.id); setEditingStatus(post.status); setForm(next); lastSaved.current = JSON.stringify(next); setAutosaveState("Saved"); setPanel("editor"); setMessage(""); document.querySelector(".editor-workspace")?.scrollIntoView({ behavior: "smooth" }); };

  const save = async (status: "draft" | "published") => {
    setSaving(true); setMessage("");
    try {
      const response = await fetch(editingId ? `/api/posts/${editingId}` : "/api/posts", { method: editingId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, status, saveReason: status === "published" ? "publish" : "manual" }) });
      const data = await response.json() as { post?: CreatorPost; error?: string };
      if (!response.ok || !data.post) throw new Error(data.error || "Unable to save story");
      setItems((current) => [data.post!, ...current.filter((item) => item.id !== data.post!.id)]);
      setEditingId(data.post.id); setEditingStatus(status); lastSaved.current = JSON.stringify(form); setAutosaveState("Saved just now"); setMessage(status === "published" ? "Story published to SwipeRead." : "Draft saved securely.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save story"); }
    finally { setSaving(false); }
  };

  useEffect(() => {
    const serialized = JSON.stringify(form);
    if (!form.title.trim() || serialized === lastSaved.current || saving) return;
    const timer = window.setTimeout(async () => {
      setAutosaveState("Saving…");
      try {
        const status = editingStatus === "archived" ? "draft" : editingStatus;
        const response = await fetch(editingId ? `/api/posts/${editingId}` : "/api/posts", { method: editingId ? "PATCH" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...form, status, saveReason: "autosave" }) });
        const data = await response.json() as { post?: CreatorPost; error?: string };
        if (!response.ok || !data.post) throw new Error(data.error || "Autosave failed");
        setItems((current) => [data.post!, ...current.filter((item) => item.id !== data.post!.id)]);
        setEditingId(data.post.id); setEditingStatus(data.post.status); lastSaved.current = serialized; setAutosaveState("Saved just now");
      } catch { setAutosaveState("Autosave failed"); }
    }, 5000);
    return () => window.clearTimeout(timer);
  }, [form, editingId, editingStatus, saving]);

  const restoreRevision = (snapshot: RevisionSnapshot) => { setForm({ ...snapshot, tags: snapshot.tags || "" }); setPanel("editor"); setAutosaveState("Restored · saving soon"); setMessage("Previous version restored to the editor."); };

  return (
    <>
      <section className="dashboard-summary">
        <article><span>Published stories</span><strong>{published}</strong><small>Visible in SwipeRead</small></article>
        <article><span>Swipe impressions</span><strong>{compact(initialAnalytics.totals.impressions)}</strong><small>Stories shown in the feed</small></article>
        <article className="accent"><span>Full reads</span><strong>{compact(initialAnalytics.totals.fullReads)}</strong><small>{openRate}% opened from SwipeRead</small></article>
        <button onClick={startNew}><span>＋</span><strong>New story</strong><small>Open the editor</small></button>
      </section>

      <section className="analytics-workspace" id="analytics">
        <div className="analytics-heading"><div><span>CREATOR ANALYTICS</span><h2>How readers respond</h2></div><small>Live lifetime performance</small></div>
        <div className="analytics-metrics">
          <article><span>Completion rate</span><strong>{completionRate}%</strong><small>of full readers reached the end</small></article>
          <article><span>Appreciations</span><strong>{compact(initialAnalytics.totals.likes)}</strong><small>reader likes</small></article>
          <article><span>Saved</span><strong>{compact(initialAnalytics.totals.bookmarks)}</strong><small>bookmarks for later</small></article>
          <article><span>Conversation</span><strong>{compact(initialAnalytics.totals.comments)}</strong><small>published comments</small></article>
          <article><span>Audience</span><strong>{compact(initialAnalytics.totals.followers)}</strong><small>followers</small></article>
          <article className="support-metric"><span>Support intent</span><strong>{compact(initialAnalytics.totals.supportClicks)}</strong><small>support-link clicks</small></article>
        </div>
        <div className="reader-funnel">
          <div><span>Swipe impressions</span><strong>{compact(initialAnalytics.totals.impressions)}</strong><i style={{ width: "100%" }}/></div>
          <div><span>Opened full read</span><strong>{compact(initialAnalytics.totals.fullReads)}</strong><i style={{ width: `${Math.max(4, openRate)}%` }}/></div>
          <div><span>Completed story</span><strong>{compact(initialAnalytics.totals.completes)}</strong><i style={{ width: `${Math.max(4, initialAnalytics.totals.impressions ? Math.round(initialAnalytics.totals.completes / initialAnalytics.totals.impressions * 100) : 0)}%` }}/></div>
        </div>
        <div className="story-performance"><header><span>STORY PERFORMANCE</span><small>Views · Reads · Engagement</small></header>{items.filter((post) => post.status === "published").length ? items.filter((post) => post.status === "published").map((post) => { const stats = initialAnalytics.stories[post.id] || { impressions: 0, fullReads: 0, completes: 0, likes: 0, bookmarks: 0, comments: 0 }; const rate = stats.impressions ? Math.round(stats.fullReads / stats.impressions * 100) : 0; return <button key={post.id} onClick={() => edit(post)}><span className={`post-tone ${post.tone}`}/><div><strong>{post.title}</strong><small>{post.topic}</small></div><span><b>{compact(stats.impressions)}</b>views</span><span><b>{compact(stats.fullReads)}</b>reads</span><span><b>{stats.likes + stats.comments + stats.bookmarks}</b>engagements</span><i>{rate}% open</i></button>; }) : <div className="analytics-empty">Publish a story to start collecting reader insights.</div>}</div>
      </section>

      <ModerationInbox />

      <section className="editor-workspace">
        <div className="editor-heading"><div><span>{editingId ? "EDITING STORY" : "NEW STORY"}</span><h2>{form.title || "Untitled idea"}</h2></div><div className="editor-heading-actions"><span className={`autosave-status ${autosaveState.includes("failed") ? "failed" : ""}`}>● {autosaveState}</span><button className="history-button" disabled={!editingId} onClick={() => setHistoryOpen(true)}>↶ History</button><div className="editor-tabs"><button onClick={() => setPanel("editor")} className={panel === "editor" ? "active" : ""}>Editor</button><button onClick={() => setPanel("preview")} className={panel === "preview" ? "active" : ""}>SwipeRead preview</button></div></div></div>
        {panel === "editor" ? <div className="editor-grid">
          <div className="writing-canvas">
            <input aria-label="Story title" className="title-input" value={form.title} onChange={(e) => update("title", e.target.value)} placeholder="Give your idea a clear title" />
            <MarkdownEditor value={form.content} onChange={(value) => update("content", value)} />
            <div className="editor-count"><span>{words} words</span><span>About {Math.max(1, Math.ceil(words / 220))} min read</span></div>
          </div>
          <aside className="publish-settings">
            <label>Cover image<ImageUploader purpose="cover" value={form.coverKey} onChange={(key) => update("coverKey", key)} /></label>
            {form.coverKey && <label>Image alt text<input value={form.coverAlt} onChange={(e) => update("coverAlt", e.target.value)} placeholder="Describe the image for readers using screen readers" maxLength={240} /></label>}
            <label>Quick Read<textarea value={form.quickRead} onChange={(e) => update("quickRead", e.target.value)} placeholder="A concise version for the swipe feed" maxLength={1600} /><small>{form.quickRead.length}/1600</small></label>
            <label>Short description<textarea value={form.excerpt} onChange={(e) => update("excerpt", e.target.value)} placeholder="Shown in search and previews" maxLength={320} /></label>
            <label className="external-url-field">Original article URL <input type="url" value={form.externalUrl} onChange={(e) => update("externalUrl", e.target.value)} placeholder="https://yourwebsite.com/article" /><em>Optional. If added, Continue full read sends readers to your website.</em></label>
            <div className="two-fields"><label>Category<input value={form.topic} onChange={(e) => update("topic", e.target.value)} placeholder="Technology" maxLength={60} /></label><label>Language<select value={form.language} onChange={(e) => update("language", e.target.value)}><option value="en">English</option><option value="hi">Hindi</option></select></label></div>
            <label>Tags<input value={form.tags} onChange={(e) => update("tags", e.target.value)} placeholder="AI, Startups, Productivity" maxLength={180} /><em>Up to 5 tags, separated by commas.</em></label>
            <label>Cover style<div className="tone-options">{["violet", "sunset", "blue", "lime", "rose"].map((tone) => <button type="button" aria-label={`${tone} cover`} key={tone} onClick={() => update("tone", tone)} className={`${tone} ${form.tone === tone ? "active" : ""}`} />)}</div></label>
          </aside>
        </div> : <div className="dashboard-preview"><article><div className={`preview-cover ${form.tone} ${form.coverKey ? "has-image" : ""}`}>{form.coverKey && <img src={`/media/${form.coverKey.split("/").map(encodeURIComponent).join("/")}`} alt={form.coverAlt || "Cover preview"} />}<span>{form.topic.toUpperCase()}</span><i/><b>SwipeRead</b></div><div><small>{authorName} · {Math.max(1, Math.ceil(words / 220))} min read</small><h2>{form.title || "Your story title appears here"}</h2><p>{form.quickRead || form.excerpt || form.content.slice(0, 360) || "Add a Quick Read to show readers the central idea before they open the full article."}</p><button>{form.externalUrl ? "Continue on your website ↗" : "Continue full read →"}</button></div></article></div>}
        <div className="editor-footer"><div>{message && <span className={message.includes("Unable") || message.includes("required") ? "error" : "success"}>{message}</span>}</div><button disabled={saving || !form.title.trim()} onClick={() => save("draft")} className="save-draft">{saving ? "Saving…" : "Save draft"}</button><button disabled={saving || !form.title.trim()} onClick={() => save("published")} className="publish-button">Publish to SwipeRead <span>↗</span></button></div>
      </section>

      <section className="post-library" id="stories"><div><span>YOUR CONTENT</span><h2>Recent stories</h2></div>{items.length === 0 ? <div className="empty-posts"><span>✦</span><h3>Your first idea is waiting</h3><p>Write a draft now. You control when it reaches SwipeRead.</p><button onClick={startNew}>Start writing</button></div> : <div className="post-table">{items.map((post) => <button key={post.id} onClick={() => edit(post)}><span className={`post-tone ${post.tone}`}/><div><strong>{post.title}</strong><small>{post.topic} · {post.wordCount} words</small></div><i className={post.status}>{post.status}</i><time>{new Date(post.updatedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</time><b>→</b></button>)}</div>}</section>
      <VersionHistory postId={editingId} open={historyOpen} onClose={() => setHistoryOpen(false)} onRestore={restoreRevision}/>
    </>
  );
}
