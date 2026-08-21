"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

type AdsenseStatus = {
  configured: boolean;
  connected: boolean;
  needsReconnect?: boolean;
  error?: string;
  account?: { name: string; displayName?: string; state?: string; pendingTasks?: string[] } | null;
  adClient?: { name: string; state?: string; productCode?: string } | null;
  adUnits?: Array<{ name: string; displayName: string; type?: string; size?: string }>;
  selectedAdUnitName?: string | null;
  automaticInsertion?: boolean;
  earnings?: { estimatedEarnings: string; pageViews: string; clicks: string; currencyCode: string; period: string } | null;
  lastSyncedAt?: string;
};

const stateLabel: Record<string, string> = {
  READY: "Approved & ready",
  NEEDS_ATTENTION: "Needs attention",
  CLOSED: "Closed",
  GETTING_READY: "Getting ready",
  REQUIRES_REVIEW: "Requires review",
  STATE_UNSPECIFIED: "Status unavailable",
};

export default function AdsensePanel() {
  const [status, setStatus] = useState<AdsenseStatus | null>(null);
  const [selected, setSelected] = useState("");
  const [automatic, setAutomatic] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  const load = async () => {
    try {
      const response = await fetch("/api/adsense/status", { cache: "no-store" });
      const data = await response.json() as AdsenseStatus;
      setStatus(data); setSelected(data.selectedAdUnitName || ""); setAutomatic(Boolean(data.automaticInsertion));
    } catch { setStatus({ configured: true, connected: false, error: "Unable to load AdSense status." }); }
  };

  useEffect(() => {
    let active = true;
    fetch("/api/adsense/status", { cache: "no-store" }).then((response) => response.json()).then((data: AdsenseStatus) => {
      if (!active) return;
      setStatus(data); setSelected(data.selectedAdUnitName || ""); setAutomatic(Boolean(data.automaticInsertion));
    }).catch(() => { if (active) setStatus({ configured: true, connected: false, error: "Unable to load AdSense status." }); });
    return () => { active = false; };
  }, []);

  const save = async () => {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/adsense/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ selectedAdUnitName: selected || null, automaticInsertion: automatic }) });
      const data = await response.json() as { error?: string };
      if (!response.ok) throw new Error(data.error || "Unable to save settings.");
      setMessage("Ad placement settings saved."); await load();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to save settings."); }
    finally { setBusy(false); }
  };

  const disconnect = async () => {
    if (!window.confirm("Disconnect AdSense and remove the stored authorization token from BlogPress?")) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/adsense/disconnect", { method: "DELETE" });
      if (!response.ok) throw new Error("Unable to disconnect AdSense.");
      setStatus({ configured: true, connected: false }); setSelected(""); setAutomatic(false); setMessage("AdSense disconnected and token removed.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to disconnect AdSense."); }
    finally { setBusy(false); }
  };

  return (
    <section className="adsense-workspace" id="monetization">
      <header className="adsense-heading"><div><span>CREATOR MONETIZATION</span><h2>Google AdSense</h2></div><div className="adsense-google-mark"><b>G</b><small>Secure OAuth connection</small></div></header>
      {!status ? <div className="adsense-loading">Checking your AdSense connection…</div> : !status.configured ? (
        <div className="adsense-setup"><span>⚙</span><div><h3>Admin setup required</h3><p>BlogPress is ready for AdSense, but the site owner must add the Google OAuth client ID, client secret, redirect URI and a 32-byte encryption key before creators can connect.</p><code>https://blogpress-swipe-read.ahmadfaizuu1999.chatgpt.site/api/adsense/callback</code></div></div>
      ) : !status.connected || status.needsReconnect ? (
        <div className="adsense-connect"><div><span>₹</span><div><h3>{status.needsReconnect ? "Reconnect Google AdSense" : "Earn from your BlogPress stories"}</h3><p>Authorize read-only access so BlogPress can show your account status, earnings and active ad units. You stay in control and can disconnect anytime.</p></div></div><Link prefetch={false} href="/api/adsense/connect">{status.needsReconnect ? "Reconnect AdSense" : "Connect with Google"} <b>↗</b></Link><small>BlogPress never receives your Google password. Google&apos;s consent screen is required.</small></div>
      ) : (
        <div className="adsense-connected">
          <div className="adsense-status-grid">
            <article><span>ACCOUNT</span><strong>{status.account?.displayName || status.account?.name}</strong><small>{status.account?.name}</small></article>
            <article><span>STATUS</span><strong className={`adsense-state state-${(status.account?.state || "unknown").toLowerCase()}`}>● {stateLabel[status.account?.state || ""] || status.account?.state}</strong><small>{status.adClient?.state === "READY" ? "Ad client ready to serve" : stateLabel[status.adClient?.state || ""] || "Ad client unavailable"}</small></article>
            <article className="adsense-earnings"><span>ESTIMATED EARNINGS</span><strong>{status.earnings ? `${status.earnings.currencyCode} ${status.earnings.estimatedEarnings}` : "—"}</strong><small>{status.earnings?.period || "Reporting unavailable"}</small></article>
            <article><span>PAGE VIEWS / CLICKS</span><strong>{status.earnings ? `${status.earnings.pageViews} / ${status.earnings.clicks}` : "—"}</strong><small>Last 28 days</small></article>
          </div>
          {status.account?.state !== "READY" ? <div className="adsense-notice"><b>Account not ready.</b> Complete the pending steps in your Google AdSense account before enabling automatic ads.</div> : null}
          <div className="adsense-controls">
            <label>Ad unit<select value={selected} onChange={(event) => { setSelected(event.target.value); if (!event.target.value) setAutomatic(false); }}><option value="">Select an active ad unit</option>{status.adUnits?.map((unit) => <option value={unit.name} key={unit.name}>{unit.displayName}{unit.type ? ` · ${unit.type.replace("TYPE_", "")}` : ""}{unit.size ? ` · ${unit.size}` : ""}</option>)}</select></label>
            <label className="adsense-toggle"><input type="checkbox" checked={automatic} disabled={!selected || status.account?.state !== "READY" || status.adClient?.state !== "READY"} onChange={(event) => setAutomatic(event.target.checked)} /><span/><div><strong>Automatic article ads</strong><small>Insert the selected Google ad unit on your BlogPress article pages.</small></div></label>
            <div className="adsense-actions"><button disabled={busy} onClick={save}>{busy ? "Saving…" : "Save settings"}</button><button disabled={busy} onClick={disconnect}>Disconnect</button></div>
          </div>
        </div>
      )}
      <footer><p>Only read-only AdSense access is requested. Ad code is loaded from Google and shown only after you enable it. You remain responsible for content and ad-policy compliance.</p><Link href="/privacy">Privacy & Google data use</Link></footer>
      {message && <div className={`adsense-message ${message.includes("saved") || message.includes("removed") ? "success" : "error"}`}>{message}</div>}
    </section>
  );
}
