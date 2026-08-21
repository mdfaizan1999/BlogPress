import Link from "next/link";
import { SITE_URL } from "../lib/site";
import { taxonomySlug } from "../lib/posts";

const sampleTopics = ["Technology", "Personal growth", "Design", "Money", "Culture"];

function BrandMark() {
  return <span className="brand-mark" aria-hidden="true">B<span>p</span></span>;
}

export default function Home() {
  const structuredData = {
    "@context": "https://schema.org", "@graph": [
      { "@type": "Organization", "@id": `${SITE_URL}/#organization`, name: "BlogPress", url: SITE_URL, logo: `${SITE_URL}/favicon.svg` },
      { "@type": "WebSite", "@id": `${SITE_URL}/#website`, name: "BlogPress", url: SITE_URL, publisher: { "@id": `${SITE_URL}/#organization` }, description: "An open publishing platform built around focused SwipeRead discovery.", potentialAction: { "@type": "SearchAction", target: { "@type": "EntryPoint", urlTemplate: `${SITE_URL}/search?q={search_term_string}` }, "query-input": "required name=search_term_string" } },
    ],
  };
  return (
    <main className="marketing-shell">
      <header className="topbar">
        <Link href="/" className="brand" aria-label="BlogPress home"><BrandMark /><span>BlogPress</span></Link>
        <nav className="desktop-nav" aria-label="Main navigation"><Link href="/swipe">Explore</Link><Link href="/topics">Trending</Link><a href="#creators">For creators</a><a href="#why">Why BlogPress</a></nav>
        <div className="header-actions"><Link className="text-button" href="/onboarding">Sign in</Link><Link className="ink-button" href="/onboarding">Start writing <span>↗</span></Link></div>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><i /> A new way to read the internet</div>
          <h1>Good ideas<br />deserve your<br /><em>attention.</em></h1>
          <p className="hero-subtitle">Discover thoughtful writing through SwipeRead—one story at a time, without the noise.</p>
          <div className="hero-actions"><Link href="/swipe" className="primary-button">Start SwipeReading <span>↓</span></Link><button className="watch-button"><i>▶</i> See how it works</button></div>
          <div className="social-proof">
            <div className="avatar-stack" aria-hidden="true"><span className="avatar a1">M</span><span className="avatar a2">R</span><span className="avatar a3">K</span><span className="avatar a4">N</span></div>
            <div><strong>Join curious minds</strong><span>Fresh perspectives, every day.</span></div>
          </div>
        </div>

        <div className="hero-visual" aria-label="SwipeRead product preview">
          <div className="orb orb-one" /><div className="orb orb-two" />
          <div className="swipe-preview">
            <div className="preview-top"><span className="mini-brand"><BrandMark /></span><span className="preview-pill">FOR YOU</span><span className="preview-dots">•••</span></div>
            <div className="preview-art"><span className="art-sun" /><span className="art-arch" /><span className="art-dot dot-a" /><span className="art-dot dot-b" /><small>CREATIVE PRACTICE</small></div>
            <div className="preview-story">
              <div className="preview-meta"><span className="tiny-avatar">AK</span> Anika Kapoor <i /> 4 min read</div>
              <h2>The quiet power of doing one thing well</h2>
              <p>We mistake motion for progress. The most meaningful work often begins when we choose depth over speed...</p>
              <button>Continue reading <span>→</span></button>
            </div>
            <div className="preview-actions"><span>♡ <b>2.4k</b></span><span>◯ <b>186</b></span><span>◇</span><span>↗</span></div>
            <div className="swipe-hint"><span>↑</span> SWIPE FOR NEXT</div>
          </div>
          <div className="floating-note note-one"><span>♡</span><div><strong>Worth your time</strong><small>Community-curated stories</small></div></div>
          <div className="floating-note note-two"><span>03</span><div><strong>Fresh perspective</strong><small>Not an endless echo</small></div></div>
        </div>
      </section>

      <section className="topic-strip" aria-label="Popular topics"><span>Explore what matters</span><div>{sampleTopics.map((topic) => <Link href={`/category/${taxonomySlug(topic)}`} key={topic}>{topic}<i>↗</i></Link>)}</div></section>

      <section className="manifesto" id="why">
        <div className="section-kicker">01 — READ DIFFERENTLY</div>
        <div><h2>Less scrolling.<br /><em>More absorbing.</em></h2><p>SwipeRead gives every story the room it deserves. No crowded timelines, no competing thumbnails—just you and one compelling idea.</p><Link href="/swipe">Experience SwipeRead <span>→</span></Link></div>
        <div className="principles">
          <article><b>01</b><h3>One story</h3><p>A focused canvas for every writer and every idea.</p></article>
          <article><b>02</b><h3>Your pace</h3><p>Read the quick version or open the complete article.</p></article>
          <article><b>03</b><h3>Better signals</h3><p>Follow curiosity, not outrage or empty engagement.</p></article>
        </div>
      </section>

      <section className="creator-section" id="creators"><div className="creator-card">
        <div className="creator-copy"><span className="section-kicker light">02 — FOR WRITERS</span><h2>Write once.<br />Reach people<br /><em>everywhere.</em></h2><p>Publish a full article and BlogPress turns it into a clean, discoverable SwipeRead experience—without taking ownership away from you.</p><Link href="/onboarding" className="lime-button">Create your author page <span>→</span></Link></div>
        <div className="writer-stats"><div className="stat-card"><span>THIS WEEK</span><strong>18.4k</strong><small>Meaningful reads <b>↗ 24%</b></small><div className="spark-bars"><i/><i/><i/><i/><i/><i/><i/></div></div><div className="mini-stat"><strong>72%</strong><span>Completion rate</span></div><div className="mini-stat violet"><strong>+842</strong><span>New followers</span></div></div>
      </div></section>

      <footer><Link href="/" className="brand"><BrandMark /><span>BlogPress</span></Link><p>Swipe. Read. Discover.</p><div><a href="#why">About</a><a href="#creators">Writers</a><Link href="/search">Search</Link><Link href="/rss.xml">RSS</Link><Link href="/privacy">Privacy</Link><Link href="/terms">Terms</Link></div></footer>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData).replace(/</g, "\\u003c") }} />
    </main>
  );
}
