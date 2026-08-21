"use client";

import { FormEvent, useEffect, useState } from "react";
import type { Story } from "../../lib/editorial-stories";

export default function DiscoveryPanel({ open, onClose, onChoose }: { open: boolean; onClose: () => void; onChoose: (stories: Story[], index: number) => void }) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("");
  const [results, setResults] = useState<Story[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const topics = ["Ideas", "Technology", "Business", "Culture", "Health", "Money", "Travel"];

  async function search(event?: FormEvent) {
    event?.preventDefault();
    if (query.trim().length < 2 && !topic) return;
    setLoading(true); setSearched(true);
    const params = new URLSearchParams({ mode: "latest" });
    if (query.trim()) params.set("q", query.trim());
    if (topic) params.set("topic", topic);
    const response = await fetch(`/api/discover?${params}`);
    const data = await response.json();
    setResults(data.stories || []); setLoading(false);
  }

  useEffect(() => { if (!open) { setSearched(false); setResults([]); } }, [open]);
  if (!open) return null;
  return <div className="discovery-backdrop" role="presentation" onMouseDown={onClose}>
    <section className="discovery-panel" role="dialog" aria-modal="true" aria-label="Search BlogPress" onMouseDown={(event) => event.stopPropagation()}>
      <header><div><small>DISCOVER BLOGPRESS</small><h2>Find your next read</h2></div><button onClick={onClose} aria-label="Close search">×</button></header>
      <form onSubmit={search}><span>⌕</span><input autoFocus value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search stories, ideas or writers"/><button>Search</button></form>
      <div className="topic-chips">{topics.map((item) => <button key={item} className={topic === item ? "active" : ""} onClick={() => { setTopic(topic === item ? "" : item); }}>{item}</button>)}</div>
      <div className="discovery-results">
        {loading ? <div className="discovery-state">Searching BlogPress…</div> : results.map((story, index) => <button key={story.id} className="discovery-result" onClick={() => onChoose(results, index)}><span className={`result-art ${story.tone}`}>{story.coverUrl ? <img src={story.coverUrl} alt=""/> : story.initials}</span><span><small>{story.topic} · {story.time}</small><strong>{story.title}</strong><em>{story.author}</em></span><b>→</b></button>)}
        {!loading && searched && results.length === 0 && <div className="discovery-state"><b>No stories found.</b><span>Try a different phrase or category.</span></div>}
        {!searched && <div className="discovery-state"><b>Search the open publishing feed.</b><span>Find stories by title, topic or creator.</span></div>}
      </div>
    </section>
  </div>;
}
