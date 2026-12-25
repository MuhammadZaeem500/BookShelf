"use client";

import { useState } from "react";
import { coverSrc } from "@/lib/covers";

const PALETTES: [string, string][] = [
  ["var(--accent-primary)", "var(--accent-contrast)"],
  ["var(--accent-primary-hover)", "var(--accent-contrast)"],
  ["var(--accent-sage)", "var(--accent-contrast)"],
  ["var(--reading)", "var(--accent-contrast)"],
  ["var(--want)", "var(--accent-contrast)"],
  ["var(--danger)", "var(--danger-contrast)"],
  ["var(--text-secondary)", "var(--accent-contrast)"],
  ["var(--accent-primary)", "var(--accent-contrast)"],
];

function isbnCoverUrl(isbn?: string | null): string | null {
  const digits = (isbn ?? "").replace(/[^0-9Xx]/g, "");
  return digits
    ? `https://covers.openlibrary.org/b/isbn/${digits}-M.jpg?default=false`
    : null;
}

function paletteFor(title: string): [string, string] {
  let hash = 0;
  for (let i = 0; i < title.length; i++) {
    hash = (hash * 31 + title.charCodeAt(i)) >>> 0;
  }
  return PALETTES[hash % PALETTES.length];
}

interface BookCoverProps {
  title: string;
  author?: string | null;
  src?: string | null;
  fallbackSrcs?: (string | null | undefined)[];
  isbn?: string | null;
  className?: string;
  compact?: boolean;
  priority?: boolean;
}

export default function BookCover({
  title,
  author,
  src,
  fallbackSrcs = [],
  isbn,
  className = "w-full",
  compact = false,
  priority = false,
}: BookCoverProps) {
  const [failed, setFailed] = useState<string[]>([]);

  const sources = [src, ...fallbackSrcs, isbnCoverUrl(isbn)]
    .map((s) => coverSrc(s, "M"))
    .filter((s): s is string => s !== null);
  const current = sources.find((s) => !failed.includes(s));
  const [bg, fg] = paletteFor(title || "Untitled");

  return (
    <div className={`group shrink-0 ${className}`}>
      <div
        className="relative aspect-[2/3] w-full overflow-hidden rounded-md border border-line bg-subtle shadow-[0_4px_14px_rgba(43,33,24,0.08)] transition-all duration-300 [container-type:inline-size] group-hover:-translate-y-0.5 group-hover:shadow-lg before:pointer-events-none before:absolute before:inset-y-0 before:left-0 before:z-10 before:w-1.5 before:bg-linear-to-r before:from-ink/20 before:to-transparent"
      >
        {current ? (
          <img
            key={current}
            src={current}
            alt={`Cover of ${title}`}
            className="h-full w-full object-cover"
            loading={priority ? "eager" : "lazy"}
            fetchPriority={priority ? "high" : "auto"}
            decoding="async"
            onError={() => setFailed((prev) => [...prev, current])}
          />
        ) : (
          <div
            role="img"
            aria-label={`Cover of ${title}${author ? ` by ${author}` : ""}`}
            className="flex h-full w-full flex-col justify-between p-[10%] pl-[16%]"
            style={{ backgroundColor: bg, color: fg }}
          >
            {!compact && (
              <span
                className="font-semibold uppercase tracking-widest opacity-60"
                style={{ fontSize: "clamp(0.4rem, 6cqw, 0.6rem)" }}
              >
                BookShelf
              </span>
            )}
            <div className="min-w-0">
              <p
                className="font-serif font-medium leading-tight line-clamp-5 break-words"
                style={{ fontSize: "clamp(0.5rem, 12cqw, 1.25rem)" }}
              >
                {title}
              </p>
              {!compact && author && (
                <p
                  className="mt-1 line-clamp-2 opacity-75"
                  style={{ fontSize: "clamp(0.4rem, 7cqw, 0.8rem)" }}
                >
                  {author}
                </p>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
