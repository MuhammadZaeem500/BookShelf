"use client";

import {
  useState, useEffect, useCallback, useRef, useSyncExternalStore,
  type CSSProperties, type MouseEvent,
} from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import {
  Bell, BookMarked, Check, CheckCircle2, Heart, MessageSquare,
  ShieldAlert, UserPlus, Users, X, Trash2,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { NotificationDropdownProps, NotificationItem } from "@/types";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";

type NotificationPage = {
  items: NotificationItem[];
  nextOffset: number | null;
  unreadCount: number;
};

const PANEL_WIDTH_PX = 384; // Tailwind w-96
const subscribeNoop = () => () => {};

export default function NotificationDropdown({
  isOpen, onClose, onUnreadCountChange, triggerRef,
}: NotificationDropdownProps) {
  const router = useRouter();
  const toast = useToast();
  const { token } = useAuth();
  const panelRef = useRef<HTMLElement | null>(null);
  // Portal target only exists in the browser; false during SSR and first hydration pass
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const [anchor, setAnchor] = useState<{ left: number; top: number } | null>(null);
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [nextOffset, setNextOffset] = useState<number | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);

  const load = useCallback(async (append = false) => {
    setLoading(true);
    try {
      const offset = append ? nextOffset ?? 0 : 0;
      const data = await fetchApi<NotificationPage>(
        `/notifications?limit=20&offset=${offset}${unreadOnly ? "&unread=true" : ""}`,
      );
      if (!data) return;
      setNotifications((current) => append ? [...current, ...data.items] : data.items);
      setNextOffset(data.nextOffset);
      setUnreadCount(data.unreadCount);
      onUnreadCountChange?.(data.unreadCount);
    } catch (error) {
      console.error("Failed to load notifications:", error);
    } finally {
      setLoading(false);
    }
  }, [nextOffset, onUnreadCountChange, unreadOnly]);

  useEffect(() => {
    if (!token) return;
    void load();
    const timer = window.setInterval(() => { void load(); }, 30_000);
    return () => window.clearInterval(timer);
  }, [load, token]);

  useEffect(() => {
    if (isOpen && token) void load();
  }, [isOpen, load, token]);

  const markRead = async (id: string) => {
    const previous = notifications;
    const wasUnread = previous.find((item) => item.id === id)?.unread;
    setNotifications((items) => unreadOnly
      ? items.filter((item) => item.id !== id)
      : items.map((item) => item.id === id ? { ...item, unread: false } : item));
    if (wasUnread) {
      const next = Math.max(0, unreadCount - 1);
      setUnreadCount(next);
      onUnreadCountChange?.(next);
    }
    try {
      await fetchApi(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" });
    } catch {
      setNotifications(previous);
      await load();
    }
  };

  const markAllRead = async () => {
    const previous = notifications;
    const oldCount = unreadCount;
    setNotifications((items) => unreadOnly ? [] : items.map((item) => ({ ...item, unread: false })));
    setUnreadCount(0);
    onUnreadCountChange?.(0);
    try {
      await fetchApi("/notifications/read-all", { method: "PATCH" });
    } catch {
      setNotifications(previous);
      setUnreadCount(oldCount);
      onUnreadCountChange?.(oldCount);
      await load();
    }
  };

  const dismiss = async (id: string, event?: MouseEvent<HTMLButtonElement>) => {
    event?.preventDefault();
    event?.stopPropagation();
    const previous = notifications;
    const wasUnread = previous.find((item) => item.id === id)?.unread;
    setNotifications((items) => items.filter((item) => item.id !== id));
    if (wasUnread) {
      const next = Math.max(0, unreadCount - 1);
      setUnreadCount(next);
      onUnreadCountChange?.(next);
    }
    try {
      await fetchApi(`/notifications/${encodeURIComponent(id)}`, { method: "DELETE" });
    } catch {
      setNotifications(previous);
      toast.error("Could not delete notification", { description: "Please try again." });
      await load();
    }
  };

  const clearAll = async () => {
    const previous = notifications;
    const previousCount = unreadCount;
    setNotifications([]);
    setUnreadCount(0);
    onUnreadCountChange?.(0);
    try {
      await fetchApi("/notifications", { method: "DELETE" });
      setNextOffset(null);
    } catch {
      setNotifications(previous);
      setUnreadCount(previousCount);
      onUnreadCountChange?.(previousCount);
      toast.error("Could not clear notifications", { description: "Please try again." });
      await load();
    }
  };

  const navigate = (item: NotificationItem) => {
    void markRead(item.id);
    onClose();
    const action = `${item.action} ${item.target ?? ""}`.toLowerCase();
    const destination = item.type === "follow" || item.type === "friend"
      ? "/activity"
      : item.type === "security" ? "/settings"
      : action.includes("shelf") ? "/library" : "/home";
    router.push(destination);
  };

  // Desktop only: anchor the panel under the bell, right-aligned to it.
  // Recomputed on resize/scroll while open.
  useEffect(() => {
    if (!isOpen) return;
    const updateAnchor = () => {
      const rect = triggerRef?.current?.getBoundingClientRect();
      if (!rect) return;
      setAnchor({ left: Math.max(8, rect.right - PANEL_WIDTH_PX), top: rect.bottom + 8 });
    };
    updateAnchor();
    window.addEventListener("resize", updateAnchor);
    window.addEventListener("scroll", updateAnchor, true);
    return () => {
      window.removeEventListener("resize", updateAnchor);
      window.removeEventListener("scroll", updateAnchor, true);
    };
  }, [isOpen, triggerRef]);

  // Close on a pointer press outside both the panel and the bell button.
  // The bell toggles itself through its own onClick, so it is excluded here.
  useEffect(() => {
    if (!isOpen) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (panelRef.current?.contains(target) || triggerRef?.current?.contains(target)) return;
      onClose();
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [isOpen, onClose, triggerRef]);

  if (!isOpen || !mounted) return null;
  const panelStyle = anchor
    ? ({ "--panel-left": `${anchor.left}px`, "--panel-top": `${anchor.top}px` } as CSSProperties)
    : undefined;
  const iconFor = (type: NotificationItem["type"]) => {
    const props = { className: "h-4 w-4 text-accent" };
    switch (type) {
      case "like": return <Heart {...props} />;
      case "follow": return <UserPlus {...props} />;
      case "friend": return <Users {...props} />;
      case "reading": return <BookMarked {...props} />;
      case "read": return <CheckCircle2 {...props} />;
      case "review": return <MessageSquare {...props} />;
      case "security": return <ShieldAlert {...props} />;
      default: return <Bell {...props} />;
    }
  };
  const time = (item: NotificationItem) => {
    if (!item.createdAt) return item.time;
    const seconds = Math.max(0, (Date.now() - new Date(item.createdAt).getTime()) / 1000);
    if (seconds < 60) return "Just now";
    if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
    if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
    return `${Math.floor(seconds / 86400)}d ago`;
  };

  return createPortal(<>
    <div role="presentation" className="fixed inset-0 z-[90] bg-scrim/20 backdrop-blur-[1px] sm:bg-transparent sm:backdrop-blur-none" />
    <section ref={panelRef} aria-label="Notifications" style={panelStyle} className="fixed left-3 right-3 top-16 z-[100] mx-auto flex max-h-[75vh] w-auto max-w-md flex-col overflow-y-auto overscroll-contain rounded-2xl border border-line bg-[#FFFDFA] opacity-100 shadow-2xl dark:bg-[#211B16] sm:left-[var(--panel-left,calc(100vw_-_408px))] sm:right-auto sm:top-[var(--panel-top,4rem)] sm:mx-0 sm:w-96 sm:max-w-none">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-subtle/50 px-3 py-3 sm:px-4">
        <div className="flex items-center gap-2"><h2 className="text-sm font-semibold text-ink">Notifications</h2><span className="pill pill-neutral">{unreadCount} unread</span></div>
        <button type="button" onClick={onClose} className="btn btn-ghost h-9 w-9 p-0 sm:hidden" aria-label="Close notifications"><X className="h-4 w-4" /></button>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-3 py-2">
        <div className="flex shrink-0 gap-1">
          {(["All", "Unread"] as const).map((label) => <button key={label} type="button" onClick={() => setUnreadOnly(label === "Unread")} className={`rounded-full px-3 py-1.5 text-xs font-semibold ${unreadOnly === (label === "Unread") ? "bg-accent/10 text-accent" : "text-ink-soft"}`}>{label}</button>)}
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1">
        <button type="button" disabled={!unreadCount} onClick={() => void markAllRead()} className="flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-medium text-accent disabled:opacity-50"><Check className="h-3.5 w-3.5 shrink-0" />Mark all read</button>
        {notifications.length > 0 && <button type="button" onClick={() => void clearAll()} className="whitespace-nowrap text-xs font-medium text-ink-soft opacity-70 hover:text-danger hover:opacity-100 focus-visible:text-danger">Clear all</button>}
        </div>
      </div>
      <div className="min-w-0 divide-y divide-line">
        {notifications.length === 0 && !loading ? <div className="px-5 py-10 text-center text-sm text-muted">{unreadOnly ? "You’re all caught up." : "No notifications yet."}</div> : notifications.map((item) => <article key={item.id} className={`flex min-w-0 items-start gap-3 p-3 ${item.unread ? "bg-subtle/70" : ""}`}>
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-subtle">{iconFor(item.type)}</span>
          <button type="button" onClick={() => navigate(item)} className="min-w-0 flex-1 text-left">
            <span className="block break-words text-sm leading-snug text-ink"><strong>{item.user}</strong>{" "}{item.action}{" "}{item.target && <strong className="font-serif text-accent">“{item.target}”</strong>}</span>
            <span className="meta mt-1 block">{time(item)}</span>
          </button>
          {item.unread && <span aria-label="Unread" className="mt-2 h-2 w-2 shrink-0 rounded-full bg-accent" />}
          <div className="flex shrink-0">
            {item.unread && <button type="button" title="Mark as read" aria-label="Mark as read" onClick={() => void markRead(item.id)} className="flex h-8 w-8 items-center justify-center rounded-lg text-muted hover:text-accent"><Check className="h-4 w-4" /></button>}
            <button type="button" title="Delete notification" aria-label="Delete notification" onClick={(event) => void dismiss(item.id, event)} className="flex h-9 w-9 items-center justify-center rounded-lg text-muted opacity-70 transition-opacity hover:text-red-500 hover:opacity-100 focus-visible:text-red-500"><Trash2 className="h-4 w-4" /></button>
          </div>
        </article>)}
        {loading && <p className="p-4 text-center text-xs text-muted">Loading notifications…</p>}
      </div>
      {nextOffset !== null && <button type="button" disabled={loading} onClick={() => void load(true)} className="border-t border-line p-3 text-sm font-semibold text-accent disabled:opacity-50">Load more</button>}
      <a href="/notifications" onClick={onClose} className="block min-w-0 break-words border-t border-line p-3 text-center text-sm font-semibold text-accent">View all notifications</a>
    </section>
  </>, document.body);
}
