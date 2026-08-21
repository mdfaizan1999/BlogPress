import { getAuthorAdCode } from "../../lib/adsense";

export default async function AdsenseSlot({ authorId }: { authorId: string }) {
  const adCode = await getAuthorAdCode(authorId);
  if (!adCode) return null;
  return (
    <aside className="article-ad-slot" aria-label="Advertisement">
      <span>ADVERTISEMENT</span>
      <div dangerouslySetInnerHTML={{ __html: adCode }} />
    </aside>
  );
}
