"use client";

import { ReadingGoalProps } from "@/src/types";

export default function ReadingGoalCard({
  year,
  booksRead,
  targetBooks,
}: ReadingGoalProps) {
  // Prevent division by zero if targetBooks is 0
  const safeTarget = targetBooks > 0 ? targetBooks : 1;
  const percentage = Math.min(Math.round((booksRead / safeTarget) * 100), 100);
  const remaining = Math.max(targetBooks - booksRead, 0);

  return (
    <div className="liquid-glass bg-surface border border-line rounded-3xl p-5 space-y-3 shadow-xs">
      <h3 className="font-serif font-bold text-xl text-ink">
        {year} Reading Goal
      </h3>

      <div className="flex items-center justify-between">
        <span className="text-xs text-ink-soft">Books read</span>
        <span className="font-bold text-accent text-base">
          {booksRead} / {targetBooks}
        </span>
      </div>

      <div className="w-full h-2.5 bg-subtle rounded-full overflow-hidden">
        <div
          className="h-full bg-linear-to-r from-accent to-accent-hover rounded-full transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <p className="text-xs text-muted">
        {percentage}% there — {remaining} {remaining === 1 ? "book" : "books"} remaining
      </p>
    </div>
  );
}
