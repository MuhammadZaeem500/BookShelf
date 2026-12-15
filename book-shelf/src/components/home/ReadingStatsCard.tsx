"use client";

import { useCallback, useEffect, useState } from "react";
import { fetchApi } from "@/lib/api";
import { LIBRARY_UPDATED_EVENT } from "@/lib/events";
import { useAuth } from "@/context/AuthContext";

interface UserStats {
  booksRead: number;
  reading: number;
  wantToRead: number;
}

const STATS_TIMEOUT_MS = 15000;

export default function ReadingStatsCard() {
  // null until the first answer arrives, so a loading or failed request never
  // shows as a real count of zero
  const [stats, setStats] = useState<UserStats | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const { token } = useAuth();

  const loadStats = useCallback(async () => {
    try {
      setLoadFailed(false);
      const data = await fetchApi<UserStats>("/users/me/stats", {
        timeoutMs: STATS_TIMEOUT_MS,
      });
      if (data) setStats(data);
    } catch (err) {
      console.error("Failed to load reading stats:", err);
      setLoadFailed(true);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadStats();

    // A book was added or its status changed somewhere else on the site
    const refresh = () => void loadStats();
    window.addEventListener(LIBRARY_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, refresh);
  }, [token, loadStats]);

  const rows = [
    { label: "Books Finished", value: stats?.booksRead },
    { label: "Currently Reading", value: stats?.reading },
    { label: "Want to Read", value: stats?.wantToRead },
  ];

  return (
    <div className="liquid-glass bg-canvas dark:bg-surface border border-line dark:border-line rounded-3xl p-5 space-y-4 transition-colors">
      <h3 className="font-serif font-bold text-xl text-ink dark:text-ink">
        Your Reading Stats
      </h3>

      {loadFailed && !stats ? (
        <div className="space-y-3 py-2 text-sm">
          <p className="text-ink-soft dark:text-muted">
            Couldn&apos;t load your stats.
          </p>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="text-sm font-semibold text-accent hover:underline cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : !stats ? (
        <div className="space-y-3 py-2 animate-pulse">
          <div className="h-4 bg-subtle dark:bg-subtle rounded w-3/4"></div>
          <div className="h-4 bg-subtle dark:bg-subtle rounded w-1/2"></div>
          <div className="h-4 bg-subtle dark:bg-subtle rounded w-2/3"></div>
        </div>
      ) : (
        <div className="space-y-3 text-sm">
          {rows.map((row) => (
            <div key={row.label} className="flex items-center justify-between">
              <span className="text-ink-soft dark:text-muted">{row.label}</span>
              <span className="font-bold text-ink dark:text-ink text-base">
                {row.value ?? 0}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
