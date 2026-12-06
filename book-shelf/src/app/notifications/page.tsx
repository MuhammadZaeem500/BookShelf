"use client";

import { useCallback, useEffect, useState, type MouseEvent } from "react";
import { Bell, Check, CheckCheck, Trash2 } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { NotificationItem } from "@/types";
import { useToast } from "@/components/ui/Toast";

type Result = { items: NotificationItem[]; unreadCount: number; nextOffset: number | null };

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(false);
  const [offset, setOffset] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);
  const toast = useToast();

  const syncUnreadCount = (count: number) => {
    setUnreadCount(count);
    window.dispatchEvent(new CustomEvent("notifications:unread-count", { detail: count }));
  };

  const load = useCallback(async (append = false) => {
    setLoading(true);
    try {
      const result = await fetchApi<Result>(`/notifications?limit=20&offset=${append ? offset ?? 0 : 0}${unread ? "&unread=true" : ""}`);
      if (result) {
        setItems((current) => append ? [...current, ...result.items] : result.items);
        setOffset(result.nextOffset);
        syncUnreadCount(result.unreadCount);
      }
    } catch (error) {
      console.error("Could not load notifications", error);
    } finally {
      setLoading(false);
    }
  }, [offset, unread]);

  useEffect(() => { void load(); }, [load]);

  const markAll = async () => {
    const previous = items;
    const previousCount = unreadCount;
    setItems((current) => unread ? [] : current.map((item) => ({ ...item, unread: false })));
    syncUnreadCount(0);
    try { await fetchApi("/notifications/read-all", { method: "PATCH" }); }
    catch {
      setItems(previous);
      syncUnreadCount(previousCount);
      toast.error("Could not mark notifications as read", { description: "Please try again." });
    }
  };
  const markRead = async (item: NotificationItem) => {
    if (!item.unread) return;
    const previousCount = unreadCount;
    setItems((current) => unread
      ? current.filter((row) => row.id !== item.id)
      : current.map((row) => row.id === item.id ? { ...row, unread: false } : row));
    syncUnreadCount(Math.max(0, unreadCount - 1));
    try { await fetchApi(`/notifications/${encodeURIComponent(item.id)}/read`, { method: "PATCH" }); }
    catch {
      syncUnreadCount(previousCount);
      toast.error("Could not mark notification as read", { description: "Please try again." });
      await load();
    }
  };
  const dismiss = async (item: NotificationItem, event?: MouseEvent<HTMLButtonElement>) => {
    event?.preventDefault();
    event?.stopPropagation();
    const previous = items;
    const previousCount = unreadCount;
    setItems((current) => current.filter((row) => row.id !== item.id));
    if (item.unread) syncUnreadCount(Math.max(0, unreadCount - 1));
    try { await fetchApi(`/notifications/${encodeURIComponent(item.id)}`, { method: "DELETE" }); }
    catch {
      setItems(previous);
      syncUnreadCount(previousCount);
      toast.error("Could not delete notification", { description: "Please try again." });
    }
  };
  const clearAll = async () => {
    const previous = items;
    const previousCount = unreadCount;
    setItems([]);
    setOffset(null);
    syncUnreadCount(0);
    try { await fetchApi("/notifications", { method: "DELETE" }); }
    catch {
      setItems(previous);
      syncUnreadCount(previousCount);
      toast.error("Could not clear notifications", { description: "Please try again." });
      await load();
    }
  };

  return <main className="mx-auto w-full max-w-3xl min-w-0 space-y-5 p-4 sm:p-6">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h1 className="font-serif text-2xl font-semibold text-ink">Notifications</h1><p className="mt-1 text-sm text-ink-soft">Updates from your reading community</p></div>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" disabled={!unreadCount} onClick={() => void markAll()} className="btn btn-secondary max-w-full whitespace-normal disabled:opacity-50"><CheckCheck className="h-4 w-4 shrink-0" />Mark all as read</button>
        {items.length > 0 && <button type="button" onClick={() => void clearAll()} className="btn btn-ghost max-w-full whitespace-normal">Clear all</button>}
      </div>
    </header>
    <nav className="flex gap-2" aria-label="Notification filter">
      {(["All", "Unread"] as const).map((label) => <button key={label} onClick={() => setUnread(label === "Unread")} className={`rounded-full px-4 py-2 text-sm font-semibold ${unread === (label === "Unread") ? "bg-accent/10 text-accent" : "bg-subtle text-ink-soft"}`}>{label}</button>)}
    </nav>
    <section className="space-y-2" aria-live="polite">
      {!loading && items.length === 0 ? <div className="liquid-glass rounded-2xl border border-line bg-surface px-6 py-12 text-center text-sm text-ink-soft"><Bell className="mx-auto mb-3 h-6 w-6 text-accent" />{unread ? "You’re all caught up." : "No notifications yet."}</div> : items.map((item) => <article key={item.id} className={`liquid-glass flex min-w-0 items-start gap-3 rounded-2xl border border-line bg-surface p-4 ${item.unread ? "ring-1 ring-accent/10" : ""}`}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-subtle text-accent"><Bell className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1"><p className="text-sm leading-relaxed text-ink"><strong>{item.user}</strong>{" "}{item.action}{" "}{item.target && <strong className="font-serif text-accent">“{item.target}”</strong>}</p><time suppressHydrationWarning className="mt-1 block text-xs text-ink-soft">{item.createdAt ? new Date(item.createdAt).toLocaleString() : item.time}</time></div>
        {item.unread && <button title="Mark as read" aria-label="Mark as read" onClick={() => void markRead(item)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft hover:text-accent"><Check className="h-4 w-4" /></button>}
        <button title="Delete notification" aria-label="Delete notification" onClick={(event) => void dismiss(item, event)} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-ink-soft opacity-70 transition-opacity hover:text-red-500 hover:opacity-100 focus-visible:text-red-500"><Trash2 className="h-4 w-4" /></button>
      </article>)}
      {loading && <p className="p-5 text-center text-sm text-ink-soft">Loading notifications…</p>}
    </section>
    {offset !== null && <button disabled={loading} onClick={() => void load(true)} className="btn btn-secondary mx-auto block">Load more</button>}
  </main>;
}
