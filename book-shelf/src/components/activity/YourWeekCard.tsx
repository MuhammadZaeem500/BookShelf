"use client";

import React, { useState, useEffect } from "react";
import { fetchApi } from "@/src/app/lib/api";
import { YourWeekProps } from "@/src/types";


export default function YourWeekCard(props: YourWeekProps) {
  const [stats, setStats] = useState<YourWeekProps | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadStats() {
      try {
        setLoading(true);
        // Updated to match NestJS controller route: GET /users/me/stats/weekly
        const data = await fetchApi<YourWeekProps>("/users/me/stats/weekly");
        setStats(data);
      } catch (err) {
        console.error("Failed to load weekly stats:", err);
        setStats(null);
      } finally {
        setLoading(false);
      }
    }

    if (props.booksFinished !== undefined || props.pagesRead !== undefined) {
      setStats(props);
      setLoading(false);
    } else {
      loadStats();
    }
  }, [props]);

  const booksFinished = stats?.booksFinished ?? props.booksFinished ?? 0;
  const pagesRead = stats?.pagesRead ?? props.pagesRead ?? 0;
  const reviewsWritten = stats?.reviewsWritten ?? props.reviewsWritten ?? 0;

  if (loading) {
    return (
      <div className="liquid-glass bg-surface border border-line rounded-3xl p-5 space-y-4 animate-pulse">
        <div className="h-5 bg-subtle rounded w-1/3" />
        <div className="grid grid-cols-3 gap-2">
          <div className="h-12 bg-subtle rounded-xl" />
          <div className="h-12 bg-subtle rounded-xl" />
          <div className="h-12 bg-subtle rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="liquid-glass bg-surface border border-line rounded-3xl p-5 space-y-4">
      <h3 className="font-serif font-bold text-xl text-ink">Your Week</h3>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="bg-subtle p-3 rounded-2xl border border-line">
          <span className="block font-bold text-lg text-ink">
            {booksFinished}
          </span>
          <span className="text-[13px] font-medium text-ink-soft">Books</span>
        </div>
        <div className="bg-subtle p-3 rounded-2xl border border-line">
          <span className="block font-bold text-lg text-ink">
            {pagesRead}
          </span>
          <span className="text-[13px] font-medium text-ink-soft">Pages</span>
        </div>
        <div className="bg-subtle p-3 rounded-2xl border border-line">
          <span className="block font-bold text-lg text-ink">
            {reviewsWritten}
          </span>
          <span className="text-[13px] font-medium text-ink-soft">Reviews</span>
        </div>
      </div>
    </div>
  );
}
