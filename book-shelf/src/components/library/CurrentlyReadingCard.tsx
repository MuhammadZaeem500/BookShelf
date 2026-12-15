"use client";

import React, { useState, useEffect } from "react";
import { fetchApi } from "@/lib/api";

interface CurrentlyReadingCardProps {
  bookId: string;
  title: string;
  author: string;
  currentPage: number;
  totalPages?: number | null;
  coverGradient?: string;
  onProgressUpdated?: () => void;
}

export default function CurrentlyReadingCard({
  bookId,
  title,
  author,
  currentPage = 0,
  totalPages,
  coverGradient = "from-accent to-accent-hover",
  onProgressUpdated,
}: CurrentlyReadingCardProps) {
  const [loading, setLoading] = useState(false);
  const [displayPages, setDisplayPages] = useState(currentPage);

  useEffect(() => {
    setDisplayPages(currentPage);
  }, [currentPage]);

  // Some books have no page count: show the page only, never an invented total
  const knownTotal: number | null =
    typeof totalPages === "number" && totalPages > 0 ? totalPages : null;
  const percentage = knownTotal
    ? Math.min(100, Math.round((displayPages / knownTotal) * 100))
    : 0;

  const handleAddPages = async (amount: number) => {
    const newPages = knownTotal
      ? Math.min(knownTotal, displayPages + amount)
      : displayPages + amount;
    setDisplayPages(newPages); // ⚡ Instant local UI update

    try {
      setLoading(true);
      await fetchApi(`/users/me/books/${bookId}/progress`, {
        method: "PATCH",
        body: JSON.stringify({ pagesRead: newPages }),
      });
      if (onProgressUpdated) {
        onProgressUpdated();
      }
    } catch (err) {
      console.error("Failed to update progress:", err);
      setDisplayPages(currentPage); // Revert if network fails
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="liquid-glass bg-surface border border-line rounded-3xl p-5 space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-serif font-bold text-xl text-ink">
          Currently Reading
        </h3>
        <div className="flex gap-2">
          <button
            disabled={loading}
            onClick={() => handleAddPages(10)}
            className="px-2.5 py-1 bg-surface border border-line text-xs font-semibold text-accent rounded-lg hover:bg-accent hover:text-on-accent transition-colors cursor-pointer disabled:opacity-50"
          >
            +10 Pages
          </button>
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div
          className={`w-14 h-20 rounded-lg bg-linear-to-b ${coverGradient} shrink-0 shadow-xs border border-black/10`}
        />

        <div className="flex-1 min-w-0 space-y-2">
          <div>
            <h4 className="font-serif font-bold text-base text-ink truncate">
              {title || "Untitled Book"}
            </h4>
            <p className="text-xs text-ink-soft truncate">
              {author || "Unknown Author"}
            </p>
          </div>

          <div className="space-y-1">
            <div className="w-full h-2 bg-subtle rounded-full overflow-hidden">
              <div
                className="h-full bg-linear-to-r from-accent to-accent-hover rounded-full transition-all duration-300"
                style={{ width: `${percentage}%` }}
              />
            </div>
            <p className="text-[13px] text-muted">
              {knownTotal !== null
                ? `Page ${displayPages.toLocaleString()} of ${knownTotal.toLocaleString()} · ${percentage}%`
                : `Page ${displayPages.toLocaleString()} · page count unknown`}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
