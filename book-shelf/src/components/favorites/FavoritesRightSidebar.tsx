"use client";

import Link from "next/link";
import { BookOpen, Heart, Library, Share2 } from "lucide-react";
import type { BookGridItem } from "@/types";

export interface FavoritesRightSidebarProps {
  featuredBook: BookGridItem | null;
  onOpenShareCard: () => void;
}

export default function FavoritesRightSidebar({
  featuredBook,
  onOpenShareCard,
}: FavoritesRightSidebarProps) {
  return (
    <div className="space-y-4 p-4">
      <div className="space-y-3 rounded-3xl border border-line bg-white p-5 dark:bg-surface">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-accent">
          <Heart className="h-3.5 w-3.5" />
          Favorite Spotlight
        </div>
        <h2 className="font-serif text-lg font-bold text-ink">
          Your All-Time Picks
        </h2>
        <p className="text-sm leading-relaxed text-ink-soft">
          {featuredBook
            ? `Highlight "${featuredBook.title}" with a shareable card or personal note.`
            : "Mark books as favorites to highlight and share them here."}
        </p>

        <div className="flex flex-col gap-2 pt-1">
          <button
            type="button"
            disabled={!featuredBook}
            onClick={onOpenShareCard}
            className="btn btn-secondary btn-sm w-full justify-start gap-2"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share Card
          </button>
          <Link
            href="/library"
            className="btn btn-ghost btn-sm w-full justify-start gap-2 bg-white! hover:bg-black/4! dark:bg-surface! dark:hover:bg-white/6!"
          >
            <Library className="h-3.5 w-3.5" />
            Browse Full Library
          </Link>
          <Link
            href="/recommended-for-you"
            className="btn btn-ghost btn-sm w-full justify-start gap-2 bg-white! hover:bg-black/4! dark:bg-surface! dark:hover:bg-white/6!"
          >
            <BookOpen className="h-3.5 w-3.5" />
            Discover More Books
          </Link>
        </div>
      </div>
    </div>
  );
}