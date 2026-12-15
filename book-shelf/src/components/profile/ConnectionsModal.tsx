"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { fetchApi } from "@/lib/api";
import { avatarColor, initialsOf } from "@/lib/avatar";
import { FOLLOWING_UPDATED_EVENT } from "@/lib/events";
import FollowButton from "@/components/search/FollowButton";
import { PrivateTag } from "@/components/ui/PrivateTag";
import type { ConnectionType, ConnectionUser } from "@/types";

const TABS: { type: ConnectionType; label: string }[] = [
  { type: "friends", label: "Friends" },
  { type: "followers", label: "Followers" },
  { type: "following", label: "Following" },
];

const EMPTY_MESSAGE: Record<ConnectionType, string> = {
  friends: "No friends yet. Friends are people you follow and who follow you back.",
  followers: "No followers yet.",
  following: "You aren't following anyone yet.",
};

const LOAD_TIMEOUT_MS = 15000;

type LoadState = "loading" | "ready" | "error";

// Friends, Followers and Following for the signed-in reader. Opens on the tab
// that was clicked, and the tabs can be switched freely.
export default function ConnectionsModal({
  initialType,
  onClose,
}: {
  initialType: ConnectionType;
  onClose: () => void;
}) {
  const [activeType, setActiveType] = useState<ConnectionType>(initialType);
  const [items, setItems] = useState<ConnectionUser[]>([]);
  const [loadState, setLoadState] = useState<LoadState>("loading");
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Partial<Record<ConnectionType, HTMLButtonElement | null>>>({});

  const load = useCallback(async (type: ConnectionType) => {
    setLoadState("loading");
    try {
      const res = await fetchApi<{ items: ConnectionUser[] }>(
        `/users/me/connections?type=${type}`,
        { timeoutMs: LOAD_TIMEOUT_MS },
      );
      setItems(res?.items ?? []);
      setLoadState("ready");
    } catch (err) {
      console.error(`Failed to load ${type}:`, err);
      setItems([]);
      setLoadState("error");
    }
  }, []);

  // Reload the visible tab whenever it changes, and when a follow changes
  // anywhere (for example an unfollow removes the row)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load(activeType);
    const refresh = () => void load(activeType);
    window.addEventListener(FOLLOWING_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(FOLLOWING_UPDATED_EVENT, refresh);
  }, [activeType, load]);

  // Move focus into the dialog, close on Escape
  useEffect(() => {
    dialogRef.current?.focus();
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Arrow keys move between tabs, as the WAI-ARIA tabs pattern expects
  const onTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const index = TABS.findIndex((tab) => tab.type === activeType);
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % TABS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = TABS.length - 1;
    else return;
    event.preventDefault();
    const target = TABS[next].type;
    setActiveType(target);
    tabRefs.current[target]?.focus();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/40 backdrop-blur-xs p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="liquid-glass bg-surface border border-line rounded-3xl w-full max-w-[calc(100vw-2rem)] sm:max-w-md max-h-[85dvh] flex flex-col shadow-xl overflow-hidden outline-none"
      >
        <div className="flex items-center justify-between p-5 pb-3">
          <h2 id={titleId} className="font-serif font-bold text-xl text-ink">
            Connections
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-8 h-8 flex items-center justify-center rounded-full bg-subtle text-ink-soft hover:bg-subtle cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div role="tablist" aria-label="Connections" className="flex gap-1.5 overflow-x-auto px-5 pb-3 pt-1 border-b border-line [scrollbar-width:none] sm:gap-2">
          {TABS.map((tab) => {
            const selected = tab.type === activeType;
            return (
              <button
                key={tab.type}
                ref={(node) => {
                  tabRefs.current[tab.type] = node;
                }}
                id={`connections-tab-${tab.type}`}
                type="button"
                role="tab"
                aria-selected={selected}
                aria-controls="connections-panel"
                tabIndex={selected ? 0 : -1}
                onKeyDown={onTabKeyDown}
                onClick={() => setActiveType(tab.type)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1.5 text-sm font-semibold cursor-pointer focus-visible:outline-2 focus-visible:outline-accent sm:px-3.5 ${
                  selected ? "bg-accent/10 text-accent" : "bg-subtle text-ink-soft hover:text-ink"
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div
          id="connections-panel"
          role="tabpanel"
          aria-labelledby={`connections-tab-${activeType}`}
          className="p-5 pt-4 overflow-y-auto flex-1"
        >
          {loadState === "loading" && (
            <div className="space-y-3 animate-pulse" aria-live="polite">
              {[1, 2, 3].map((i) => (
                <div key={i} className="h-14 bg-subtle rounded-2xl w-full" />
              ))}
            </div>
          )}

          {loadState === "error" && (
            <div className="py-8 text-center text-sm space-y-3">
              <p className="text-danger">Couldn&apos;t load this list.</p>
              <button
                type="button"
                onClick={() => void load(activeType)}
                className="px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-on-accent text-xs font-semibold cursor-pointer"
              >
                Try again
              </button>
            </div>
          )}

          {loadState === "ready" && items.length === 0 && (
            <p className="py-8 text-center text-sm text-muted">{EMPTY_MESSAGE[activeType]}</p>
          )}

          {loadState === "ready" && items.length > 0 && (
            <ul className="space-y-3">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-3 sm:flex-row sm:items-center"
                >
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                  {item.avatarUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={item.avatarUrl} alt="" className="h-10 w-10 shrink-0 rounded-full object-cover" />
                  ) : (
                    <div
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white"
                      style={{ backgroundColor: avatarColor(item.id) }}
                    >
                      {initialsOf(item.name)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <p className="flex min-w-0 flex-wrap items-center gap-1.5 text-sm font-bold text-ink">
                      <span className="break-words sm:truncate">{item.name}</span>
                      {item.isPrivate && <PrivateTag />}
                    </p>
                    <p className="break-all text-xs text-muted sm:truncate sm:break-normal">
                      {item.username ? `@${item.username}` : "Reader"}
                      {item.followsYou && activeType !== "followers" ? " · Follows you" : ""}
                    </p>
                    {item.bio && <p className="break-words text-xs text-ink-soft sm:truncate">{item.bio}</p>}
                  </div>
                  </div>

                  <div className="shrink-0 sm:self-center">
                    <FollowButton
                      userId={item.id}
                      initialFollowing={item.isFollowing}
                      isPrivate={item.isPrivate}
                      followsYou={item.followsYou}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
