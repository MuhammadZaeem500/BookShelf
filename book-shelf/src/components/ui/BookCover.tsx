"use client";

import { useState } from "react";

// Warm hardcover palettes: [background, text]. The title picks one, so the same
// book always gets the same cover.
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

// Plain http covers are upgraded so they load on the https site
function secureUrl(url: string): string {
  return url.replace(/^http:\/\//i, "https://");
}

// ?default=false makes Open Library answer 404 (not a blank image) when it has no cover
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
  // Tried in order; a missing, empty or broken one falls through to the next
  src?: string | null;
  fallbackSrcs?: (string | null | undefined)[];
  // When there is no usable image, Open Library's cover for this ISBN is tried
  isbn?: string | null;
  // Width comes from here (for example "w-20"); height follows the 2:3 ratio
  className?: string;
  // Small thumbnails: drop the author line and the brand mark
  compact?: boolean;
  priority?: boolean;
}

// A 2:3 book cover with a lit spine edge and a hover lift. If no image is
// available (or it fails to load) it draws a typographic hardcover instead,
// never a broken image icon.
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
    .filter((s): s is string => typeof s === "string" && s.trim().length > 0)
    .map((s) => secureUrl(s.trim()));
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
                Bookshelf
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
