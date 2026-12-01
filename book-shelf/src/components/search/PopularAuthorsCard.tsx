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
    <div className="bg-[#FAF7F2] dark:bg-[#1a1816] rounded-lg p-5 border border-[#E8D7C3] dark:border-[#333]">
      <h3 className="text-lg font-bold text-[#141211] dark:text-[#FAF7F2] mb-4">
        Popular Authors
      </h3>

      {loading ? (
        <div className="text-center py-8 text-gray-500">Loading authors...</div>
      ) : authors.length > 0 ? (
        <div className="space-y-3">
          {authors.map((author) => (
            <div
              key={author.name}
              className="flex items-center gap-3 p-3 rounded-lg hover:bg-[#F0E6D8] dark:hover:bg-[#2a2622] cursor-pointer transition-colors"
              onClick={() => onSelectAuthor?.(author)}
            >
              <div
                className="w-10 h-10 rounded-full flex items-center justify-center text-white font-semibold shrink-0"
                style={{ backgroundColor: author.bg }}
              >
                {author.initials}
              </div>
              <div className="grow min-w-0">
                <p className="font-semibold text-[#141211] dark:text-[#FAF7F2] truncate">
                  {author.name}
                </p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {author.booksCount} book{author.booksCount !== 1 ? "s" : ""}
                </p>
              </div>
              <ChevronRight className="w-5 h-5 text-[#C85A2B] dark:text-[#E8A87C] shrink-0" />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-8 text-gray-500">
          No popular authors found
        </div>
      )}
    </div>
  );
}
