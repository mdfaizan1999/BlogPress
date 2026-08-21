import Link from "next/link";

export default function OfflinePage() {
  return <main className="offline-page"><span className="brand-mark">B<span>p</span></span><small>YOU’RE OFFLINE</small><h1>Your next idea<br/>is waiting.</h1><p>Reconnect to load fresh SwipeRead stories. Previously opened pages may still be available.</p><Link href="/swipe">Try SwipeRead again →</Link></main>;
}
