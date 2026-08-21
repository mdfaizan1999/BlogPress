import Link from "next/link";
import { redirect } from "next/navigation";
import { requireChatGPTUser, chatGPTSignOutPath } from "../../chatgpt-auth";
import { ensureUser } from "../../../lib/current-user";
import AdminReportQueue from "../../components/admin-report-queue";

export const dynamic = "force-dynamic";

export default async function AdminModerationPage() {
  const identity = await requireChatGPTUser("/admin/moderation");
  const user = await ensureUser(identity);
  if (user.role !== "admin") redirect("/dashboard");
  return <main className="admin-moderation-page">
    <aside className="admin-moderation-sidebar"><Link href="/" className="brand"><span className="brand-mark">B<span>p</span></span><span>BlogPress</span></Link><div><small>ADMIN</small><h1>Trust & Safety</h1><p>Review reader reports and keep SwipeRead useful.</p></div><nav><Link href="/admin/moderation" className="active">◉ Report queue</Link><Link href="/dashboard">▦ Creator dashboard</Link><Link href="/swipe">↗ Open SwipeRead</Link></nav><a href={chatGPTSignOutPath("/")}>Sign out</a></aside>
    <section className="admin-moderation-main"><header><div><span>ADMIN CONTROL CENTER</span><h2>Moderation</h2></div><div><span>{user.displayName}</span><b>{user.displayName.slice(0, 2).toUpperCase()}</b></div></header><AdminReportQueue /></section>
  </main>;
}
