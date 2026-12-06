"use client";

import Link from "next/link";
import { Bookmark, BookOpen, Plus, SlidersHorizontal, Sparkles } from "lucide-react";
import type { WantToReadBook } from "@/types";

export interface WantToReadRightSidebarProps {
  featuredBook: WantToReadBook | null;
  onOpenPriority: () => void;
  onOpenAddBook: () => void;
}

export default function WantToReadRightSidebar({
  featuredBook,
  onOpenPriority,
  onOpenAddBook,
}: WantToReadRightSidebarProps) {
  return (
    <div className="space-y-4 p-4">
      <div className="space-y-3 rounded-3xl border border-line bg-white p-5 dark:bg-surface">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-accent">
          <Bookmark className="h-3.5 w-3.5" />
          Reading Queue
        </div>
        <h2 className="font-serif text-lg font-bold text-ink">
          Plan Your Next Read
        </h2>

        {featuredBook ? (
          <div className="space-y-1 rounded-2xl border border-line bg-white p-3 dark:bg-surface">
            <p className="text-xs text-muted">Top queued book</p>
            <p className="line-clamp-2 text-sm font-medium text-ink">
              {featuredBook.title}
            </p>
            <p className="line-clamp-1 text-xs text-ink-soft">
              {featuredBook.author}
            </p>
          </div>
        ) : (
          <p className="text-sm leading-relaxed text-ink-soft">
            Save books you want to read later and organize when you pick them up.
          </p>
        )}

        <div className="flex flex-col gap-2 pt-1">
          <button type="button" onClick={onOpenAddBook} className="btn btn-primary btn-sm w-full justify-start gap-2">
            <Plus className="h-3.5 w-3.5" />
            Add Book to Want to Read
          </button>
          {featuredBook && (
            <button
              type="button"
              onClick={onOpenPriority}
              className="btn btn-secondary btn-sm w-full justify-start gap-2"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              Set Reading Priority
            </button>
          )}
          <Link
            href="/recommended-for-you"
            className="btn btn-ghost btn-sm w-full justify-start gap-2 bg-white! hover:bg-black/4! dark:bg-surface! dark:hover:bg-white/6!"
          >
            <Sparkles className="h-3.5 w-3.5" />
            Explore Recommendations
          </Link>
          <Link
            href="/library"
            className="btn btn-ghost btn-sm w-full justify-start gap-2 bg-white! hover:bg-black/4! dark:bg-surface! dark:hover:bg-white/6!"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Open Full Library
          </Link>
        </div>
      </div>
    </div>
  );
}
