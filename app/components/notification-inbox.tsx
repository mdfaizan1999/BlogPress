"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

type Notification = {
  id: string; type: "like" | "comment" | "follow"; readAt: string | null; createdAt: string;
  actorName: string; actorHandle: string; actorAvatarUrl: string | null; postTitle: string | null;
  commentBody: string | null; href: string;
};

function message(item: Notification) {
  if (item.type === "follow") return "started following you";
  if (item.type === "comment") return `commented on “${item.postTitle}”`;
  return `liked “${item.postTitle}”`;
}

export default function NotificationInbox() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Notification[]>([]);
  const [unread, setUnread] = useState(0);
  useEffect(() => {
    fetch("/api/notifications").then((response) => response.ok ? response.json() : null).then((data) => { if (data) { setItems(data.notifications); setUnread(data.unread); } }).catch(() => undefined);
  }, []);
  async function show() {
    setOpen(true);
    if (unread) {
      await fetch("/api/notifications", { method: "PATCH" });
      setUnread(0); setItems((current) => current.map((item) => ({ ...item, readAt: item.readAt || new Date().toISOString() })));
    }
  }
  return <div className="notification-inbox">
    <button className="notification-bell" onClick={() => open ? setOpen(false) : show()} aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}>♢{unread > 0 && <b>{unread > 9 ? "9+" : unread}</b>}</button>
    {open && <><button className="notification-dismiss" onClick={() => setOpen(false)} aria-label="Close notifications"/><section className="notification-panel"><header><div><small>ACTIVITY</small><h2>Notifications</h2></div><button onClick={() => setOpen(false)}>×</button></header><div>{items.length ? items.map((item) => <Link href={item.href} key={item.id} className={!item.readAt ? "unread" : ""} onClick={() => setOpen(false)}><span className="notification-avatar">{item.actorAvatarUrl ? <img src={item.actorAvatarUrl} alt=""/> : item.actorName.slice(0, 1).toUpperCase()}</span><span><strong>{item.actorName}</strong> {message(item)}{item.commentBody && <em>“{item.commentBody.slice(0, 100)}”</em>}<small>{new Date(item.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</small></span><b>→</b></Link>) : <div className="notification-empty"><span>✦</span><strong>You’re all caught up</strong><small>New likes, comments and followers will appear here.</small></div>}</div></section></>}
  </div>;
}
