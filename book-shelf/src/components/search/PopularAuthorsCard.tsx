"use client";

import React, { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { PopularAuthorsCardProps, AuthorItem } from "@/src/types";
import { fetchApi } from "@/src/app/lib/api";

const AVATAR_COLORS = [
  "#2C3E50", "#7B3F00", "#1B4F72", "#4A235A", "#145A32", "#78281F",
];

export default function PopularAuthorsCard({
  authors: initialAuthors,
  onSelectAuthor,
}: PopularAuthorsCardProps) {
  const [authors, setAuthors] = useState<AuthorItem[]>(initialAuthors || []);
  const [loading, setLoading] = useState(!!initialAuthors);

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetchApi<any>("/books/search", { suppressError: true });
        if (!res) {
          setAuthors(initialAuthors || []);
          return;
        }

        // Extract top authors from search results
        const authorMap = new Map<string, number>();
        
        // If there's data, process it; otherwise use fallback
        if (Array.isArray(res) && res.length > 0) {
          res.forEach((item: any) => {
            const author = item.author || item.authorName || "Unknown";
            authorMap.set(author, (authorMap.get(author) || 0) + 1);
          });
        }

        // Convert to sorted array
        const sortedAuthors: AuthorItem[] = Array.from(authorMap.entries())
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([name, count], idx) => ({
            name,
            booksCount: count,
            initials: name
              .split(" ")
              .map((word) => word[0])
              .join("")
              .toUpperCase(),
            bg: AVATAR_COLORS[idx % AVATAR_COLORS.length],
          }));

        setAuthors(sortedAuthors.length > 0 ? sortedAuthors : (initialAuthors || []));
      } catch (error) {
        // Silently fail and use fallback
        setAuthors(initialAuthors || []);
      } finally {
        setLoading(false);
      }
    };

    // Only load if we don't have initial authors
    if (!initialAuthors || initialAuthors.length === 0) {
      load();
    } else {
      setLoading(false);
    }
  }, [initialAuthors]);

  return (
    <div className="rounded-2xl border border-line bg-surface p-5">
      <h3 className="mb-4 text-lg font-semibold tracking-tight text-ink">
        Popular Authors
      </h3>

      {loading ? (
        <div className="space-y-3" aria-busy="true" aria-label="Loading authors">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 p-3">
              <div className="skeleton h-10 w-10 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-2/3" />
                <div className="skeleton h-3 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : authors.length > 0 ? (
        <div className="space-y-1">
          {authors.map((author) => (
            <button
              type="button"
              key={author.name}
              className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-subtle"
              onClick={() => onSelectAuthor?.(author)}
            >
              <div
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold text-white"
                style={{ backgroundColor: author.bg }}
              >
                {author.initials}
              </div>
              <div className="min-w-0 grow">
                <p className="truncate font-semibold text-ink">{author.name}</p>
                <p className="text-sm text-ink-soft">
                  {author.booksCount} book{author.booksCount !== 1 ? "s" : ""}
                </p>
              </div>
              <ChevronRight className="h-5 w-5 shrink-0 text-accent" />
            </button>
          ))}
        </div>
      ) : (
        <div className="py-8 text-center text-sm text-muted">
          No popular authors found
        </div>
      )}
    </div>
  );
}
