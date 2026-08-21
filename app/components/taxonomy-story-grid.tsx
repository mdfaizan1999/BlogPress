import Link from "next/link";
import { mediaUrl } from "../../lib/media";
import { readingTime, taxonomySlug } from "../../lib/posts";

export type TaxonomyStory = {
  id: string; title: string; slug: string; excerpt: string; quickRead: string; externalUrl: string | null;
  coverKey: string | null; coverAlt: string; topic: string; tone: string; wordCount: number;
  author: string; handle: string;
};

export default function TaxonomyStoryGrid({ stories }: { stories: TaxonomyStory[] }) {
  return <div className="taxonomy-story-grid">{stories.map((story) => {
    const href = story.externalUrl || `/@${story.handle}/${story.slug}`;
    return <article key={story.id}>
      <Link href={href} className={`taxonomy-story-art ${story.tone} ${story.coverKey ? "has-cover" : ""}`}>{story.coverKey ? <img src={mediaUrl(story.coverKey)!} alt={story.coverAlt || ""}/> : <><span/><i/></>}<b>{story.topic}</b></Link>
      <div><small>{story.author} · {readingTime(story.wordCount)}</small><h2><Link href={href}>{story.title}</Link></h2><p>{story.quickRead || story.excerpt}</p><footer><Link href={`/category/${taxonomySlug(story.topic)}`}>{story.topic}</Link><Link href={href}>Read <span>{story.externalUrl ? "↗" : "→"}</span></Link></footer></div>
    </article>;
  })}</div>;
}
