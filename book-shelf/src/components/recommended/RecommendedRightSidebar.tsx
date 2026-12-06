"use client";

import Link from "next/link";
import { Bookmark, SlidersHorizontal, Sparkles } from "lucide-react";
import type { RecommendedBook } from "@/types";

export interface RecommendedRightSidebarProps {
  featuredBook: RecommendedBook | null;
  onOpenBreakdown: () => void;
  onOpenTuning: () => void;
}

export default function RecommendedRightSidebar({
  featuredBook,
  onOpenBreakdown,
  onOpenTuning,
}: RecommendedRightSidebarProps) {
  return (
    <div className="space-y-4 p-4">
      <div className="space-y-3 rounded-3xl border border-line bg-white p-5 dark:bg-surface">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-accent">
          <Sparkles className="h-3.5 w-3.5" />
          Discovery Tools
        </div>
        <h2 className="font-serif text-lg font-bold text-ink">
          Shape Your Suggestions
        </h2>
        <p className="text-sm leading-relaxed text-ink-soft">
          Inspect why a book matched your taste or adjust your preferred genres.
        </p>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            disabled={!featuredBook}
            onClick={onOpenBreakdown}
            className="btn btn-secondary btn-sm w-full justify-start gap-2"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Recommendation Breakdown
          </button>
          <button
            type="button"
            onClick={onOpenTuning}
            className="btn btn-ghost btn-sm w-full justify-start gap-2 bg-white! hover:bg-black/4! dark:bg-surface! dark:hover:bg-white/6!"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Tune Recommendations
          </button>
          <Link
            href="/want-to-read"
            className="btn btn-ghost btn-sm w-full justify-start gap-2 bg-white! hover:bg-black/4! dark:bg-surface! dark:hover:bg-white/6!"
          >
            <Bookmark className="h-3.5 w-3.5" />
            View Want to Read
          </Link>
        </div>
      </div>
    </div>
  );
}