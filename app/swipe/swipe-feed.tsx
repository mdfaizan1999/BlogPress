"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { editorialStories, type Story } from "../../lib/editorial-stories";
import { CommentsPanel, FollowButton, ReportDialog, usePostEngagement } from "../components/engagement";
import DiscoveryPanel from "../components/discovery-panel";
import SupportLink from "../components/support-link";

function BrandMark() { return <span className="brand-mark small" aria-hidden="true">B<span>p</span></span>; }

export default function SwipeFeed({ initialStories = [] }: { initialStories?: Story[] }) {
  const [index, setIndex] = useState(0);
  const [liked, setLiked] = useState<number[]>([]);
  const [saved, setSaved] = useState<number[]>([]);
  const [feedMode, setFeedMode] = useState("for-you");
  const [filteredStories, setFilteredStories] = useState<Story[]>([]);
  const [forYouStories, setForYouStories] = useState<Story[]>(initialStories);
  const [personalized, setPersonalized] = useState(false);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const touchStart = useRef(0);
  const locked = useRef(false);
  const stories = feedMode === "for-you" ? (forYouStories.length ? forYouStories : editorialStories) : filteredStories;
  const story = stories[index] || editorialStories[0];
  const hasStories = stories.length > 0;
  const engagement = usePostEngagement(hasStories ? story.id : undefined);

  const move = (direction: number) => { setIndex((current) => Math.max(0, Math.min(stories.length - 1, current + direction))); };

  useEffect(() => {
    fetch("/api/discover?mode=for-you").then((response) => response.json()).then((data) => { if (data.stories?.length) setForYouStories(data.stories); setPersonalized(Boolean(data.personalized)); }).catch(() => undefined);
  }, []);

  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (["ArrowDown", "PageDown", "j"].includes(event.key)) move(1);
      if (["ArrowUp", "PageUp", "k"].includes(event.key)) move(-1);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);

  useEffect(() => {
    setCommentsOpen(false);
    setReportOpen(false);
    if (!story.id) return;
    fetch("/api/reading-events", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId: story.id, eventType: "impression", progress: 0 }) }).catch(() => undefined);
  }, [story.id]);

  const wheel = (event: React.WheelEvent) => {
    if (Math.abs(event.deltaY) < 30 || locked.current) return;
    locked.current = true; move(event.deltaY > 0 ? 1 : -1); window.setTimeout(() => { locked.current = false; }, 700);
  };

  const toggle = (list: number[], setter: (value: number[]) => void) => setter(list.includes(index) ? list.filter((x) => x !== index) : [...list, index]);
  const togglePersistent = async (type: "like" | "bookmark", list: number[], setter: (value: number[]) => void) => {
    if (story.id) { await engagement.toggle(type); return; }
    toggle(list, setter);
  };
  const openFullRead = () => {
    if (story.id) fetch("/api/reading-events", { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ postId: story.id, eventType: "full_read", progress: 10 }) }).catch(() => undefined);
  };

  async function selectFeed(mode: "for-you" | "following" | "latest" | "saved") {
    setFeedMode(mode); setIndex(0); setCommentsOpen(false); setReportOpen(false);
    if (mode === "for-you") {
      setLoadingFeed(true);
      const response = await fetch("/api/discover?mode=for-you"); const data = await response.json();
      if (data.stories?.length) setForYouStories(data.stories); setPersonalized(Boolean(data.personalized)); setLoadingFeed(false); return;
    }
    setLoadingFeed(true);
    const response = await fetch(`/api/discover?mode=${mode}`);
    if (response.status === 401) { window.location.href = `/signin-with-chatgpt?return_to=${encodeURIComponent(`/swipe?feed=${mode}`)}`; return; }
    const data = await response.json(); setFilteredStories(data.stories || []); setLoadingFeed(false);
  }

  return (
    <main className="feed-shell" onWheel={wheel} onTouchStart={(e) => touchStart.current = e.touches[0].clientY} onTouchEnd={(e) => { const delta = touchStart.current - e.changedTouches[0].clientY; if (Math.abs(delta) > 55) move(delta > 0 ? 1 : -1); }}>
      <aside className="feed-sidebar">
        <Link href="/" className="feed-logo"><BrandMark /></Link>
        <nav aria-label="Feed navigation"><button onClick={() => selectFeed("for-you")} className={`side-item ${feedMode === "for-you" ? "active" : ""}`}><span>⌂</span><b>Home</b></button><button onClick={() => setSearchOpen(true)} className={`side-item ${feedMode === "search" ? "active" : ""}`}><span>⌕</span><b>Search</b></button><button onClick={() => selectFeed("saved")} className={`side-item ${feedMode === "saved" ? "active" : ""}`}><span>◇</span><b>Saved</b></button><button onClick={() => selectFeed("following")} className={`side-item ${feedMode === "following" ? "active" : ""}`}><span>♧</span><b>Following</b></button></nav>
        <Link href="/onboarding" className="write-fab" aria-label="Write a story">＋</Link><Link href="/dashboard" className="profile-bubble">MF</Link>
      </aside>

      <section className="feed-stage">
        <header className="feed-topbar"><div className="feed-tabs"><button onClick={() => selectFeed("for-you")} className={feedMode === "for-you" ? "active" : ""}>For you</button><button onClick={() => selectFeed("following")} className={feedMode === "following" ? "active" : ""}>Following</button><button onClick={() => selectFeed("latest")} className={feedMode === "latest" ? "active" : ""}>Latest</button></div>{feedMode === "for-you" && <span className={`feed-personalized ${personalized ? "active" : ""}`}>✦ {personalized ? "Personalized" : "Fresh picks"}</span>}<button onClick={() => setSearchOpen(true)} className="feed-settings">⌕ <span>Search</span></button></header>
        {hasStories ? <div className="story-frame" key={`${feedMode}-${index}`}>
          <article className="story-card">
            <div className={`story-art ${story.tone} ${story.coverUrl ? "has-cover" : ""}`}>{story.coverUrl && <img className="story-cover-image" src={story.coverUrl} alt={story.coverAlt || ""} />}<span className="story-topic">{story.topic}</span><div className="visual-shape shape-one"/><div className="visual-shape shape-two"/><div className="visual-shape shape-three"/><div className="story-count">0{index + 1}<span>/0{stories.length}</span></div></div>
            <div className="story-content">
              <div className="story-author"><span className={`author-avatar ${story.tone}`}>{story.initials}</span><div><strong>{story.author}</strong><small>{story.time} · Today</small></div>{story.authorId ? <FollowButton authorId={story.authorId}/> : <button>Follow</button>}</div>
              <h1>{story.title}</h1><p>{story.dek}</p><Link className="continue-button" onClick={openFullRead} href={story.externalUrl || `/@${story.handle}/${story.slug}`}>Continue full read <span>{story.externalUrl ? "↗" : "→"}</span></Link><div className="story-tags"><span>{story.tags?.[0] ? `#${story.tags[0]}` : "Thoughtful"}</span><span>{story.recommendationReason || (story.externalUrl ? "Creator website" : story.id ? "New on BlogPress" : "Editor’s pick")}</span></div>
            </div>
          </article>
          <div className="action-rail" aria-label="Story actions"><button onClick={() => togglePersistent("like", liked, setLiked)} className={(story.id ? engagement.state.liked : liked.includes(index)) ? "selected" : ""}><span>♡</span><b>{story.id ? engagement.state.likes : liked.includes(index) ? "Liked" : story.likes}</b></button><button onClick={() => story.id && setCommentsOpen(true)}><span>◯</span><b>{story.id ? engagement.state.comments : story.comments}</b></button><button onClick={() => togglePersistent("bookmark", saved, setSaved)} className={(story.id ? engagement.state.bookmarked : saved.includes(index)) ? "selected" : ""}><span>◇</span><b>{story.id ? engagement.state.bookmarked ? "Saved" : "Save" : saved.includes(index) ? "Saved" : "Save"}</b></button><button onClick={() => navigator.share ? navigator.share({ title: story.title, url: story.externalUrl || `${window.location.origin}/@${story.handle}/${story.slug}` }) : navigator.clipboard?.writeText(story.externalUrl || `${window.location.origin}/@${story.handle}/${story.slug}`)}><span>↗</span><b>Share</b></button><button className="more-action" aria-label="Report story" onClick={() => story.id && setReportOpen(true)}><span>•••</span></button></div>
        </div> : <div className="feed-empty"><span>{loadingFeed ? "◌" : "◇"}</span><h2>{loadingFeed ? "Loading your feed…" : feedMode === "saved" ? "No saved stories yet" : feedMode === "following" ? "Your following feed is ready" : "No stories found"}</h2><p>{loadingFeed ? "Finding fresh stories for you." : feedMode === "saved" ? "Tap Save on any SwipeRead story and it will appear here." : feedMode === "following" ? "Follow a creator and their newest stories will appear here." : "Try another discovery view."}</p><button onClick={() => selectFeed("for-you")}>Return to For you</button></div>}
        <div className="feed-progress" aria-label={`Story ${index + 1} of ${stories.length}`}>{stories.map((_, i) => <button key={i} onClick={() => setIndex(i)} className={i === index ? "active" : ""} aria-label={`Open story ${i + 1}`} />)}</div>
        {hasStories && <div className="next-story"><span>{index === stories.length - 1 ? "YOU’RE ALL CAUGHT UP" : "NEXT STORY"}</span><strong>{index === stories.length - 1 ? "More ideas are on the way" : stories[index + 1].title}</strong>{index < stories.length - 1 && <button onClick={() => move(1)}>↓</button>}</div>}
      </section>

      {hasStories ? <aside className="context-panel"><div className="context-top"><span>ABOUT THE WRITER</span><button>•••</button></div><span className={`large-avatar ${story.tone}`}>{story.initials}</span><h2>{story.author}</h2><p>{story.role}. Writing about attention, modern life and the choices that shape our days.</p><div className="author-numbers"><span><b>{story.authorId ? "Live" : "18.6k"}</b>Followers</span><span><b>{story.authorId ? "New" : "42"}</b>Stories</span></div>{story.authorId ? <FollowButton authorId={story.authorId} className="follow-wide"/> : <button className="follow-wide">＋ Follow</button>}{story.authorId && story.supportUrl && <SupportLink authorId={story.authorId} postId={story.id} url={story.supportUrl} label={story.supportLabel || "Support my work"} source="swipe" className="support-wide"/>}<div className="topic-box"><span>MORE IN {story.topic}</span><p>{stories[(index + 1) % stories.length].title}</p><button onClick={() => move(index === stories.length - 1 ? -1 : 1)}>Read next <b>→</b></button></div><div className="keyboard-note"><span>↑ ↓</span> Use keys to navigate</div></aside> : <aside className="context-panel empty-context"><span>DISCOVER</span><h2>Your reading space</h2><p>Search across stories or return to the main feed.</p></aside>}

      {story.id && <CommentsPanel postId={story.id} open={commentsOpen} onClose={() => setCommentsOpen(false)} onAdded={() => engagement.setState((current) => ({ ...current, comments: current.comments + 1 }))}/>} 
      {story.id && <ReportDialog postId={story.id} open={reportOpen} onClose={() => setReportOpen(false)}/>}
      <DiscoveryPanel open={searchOpen} onClose={() => setSearchOpen(false)} onChoose={(results, chosenIndex) => { setFilteredStories(results); setFeedMode("search"); setIndex(chosenIndex); setSearchOpen(false); }}/>

    </main>
  );
}
