"use client";

import { useEffect, useState } from "react";
import { fetchApi } from "@/src/app/lib/api";
import { useAuth } from "@/src/app/context/AuthContext";

interface UserStats {
  booksRead: number;
  reading: number;
  wantToRead: number;
}

export default function ReadingStatsCard() {
  const [stats, setStats] = useState<UserStats>({
    booksRead: 0,
    reading: 0,
    wantToRead: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const { token } = useAuth();

  useEffect(() => {
    if (!token) {
      setIsLoading(false);
      return;
    }
    const loadStats = async () => {
      try {
        const data = await fetchApi<UserStats>("/users/me/stats");
        if (data) {
          setStats(data);
        }
      } catch (err) {
        console.error("Failed to load reading stats:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadStats();
  }, [token]);

  return (
    <div className="liquid-glass bg-canvas dark:bg-surface border border-line dark:border-line rounded-3xl p-5 space-y-4 transition-colors">
      <h3 className="font-serif font-bold text-xl text-ink dark:text-ink">
        Your Reading Stats
      </h3>

      {isLoading ? (
        <div className="space-y-3 py-2 animate-pulse">
          <div className="h-4 bg-subtle dark:bg-subtle rounded w-3/4"></div>
          <div className="h-4 bg-subtle dark:bg-subtle rounded w-1/2"></div>
          <div className="h-4 bg-subtle dark:bg-subtle rounded w-2/3"></div>
        </div>
      ) : (
        <div className="space-y-3 text-sm">
          <div className="flex items-center justify-between">
            <span className="text-ink-soft dark:text-muted">Books Finished</span>
            <span className="font-bold text-ink dark:text-ink text-base">
              {stats.booksRead ?? 0}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-ink-soft dark:text-muted">Currently Reading</span>
            <span className="font-bold text-ink dark:text-ink text-base">
              {stats.reading ?? 0}
            </span>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-ink-soft dark:text-muted">Want to Read</span>
            <span className="font-bold text-ink dark:text-ink text-base">
              {stats.wantToRead ?? 0}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
