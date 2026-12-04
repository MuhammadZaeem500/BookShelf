"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { useTypeAhead } from "@/src/app/lib/useTypeAhead";
import { BookSuggestion, UserSearchResult } from "@/src/types";
import BookSearchResults from "@/src/components/search/BookSearchResults";

const MIN_QUERY_LENGTH = 2;
const DEBOUNCE_MS = 300;

interface BookSearchBoxProps {
  variant?: "navbar" | "page";
}

// Search input with an Instagram-style dropdown: matches appear right under
// the box (not at the bottom of the page), and each match can be started or
// logged as read straight from the list.
export default function BookSearchBox({
  variant = "navbar",
}: BookSearchBoxProps) {
  const isPage = variant === "page";
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  const trimmed = query.trim();
  const canSearch = trimmed.length >= MIN_QUERY_LENGTH;

  // Books and people are searched separately, so a slow external book lookup
  // never holds up the people results.
  const books = useTypeAhead<BookSuggestion>(
    "/books/suggest",
    trimmed,
    canSearch,
    DEBOUNCE_MS,
  );
  const people = useTypeAhead<UserSearchResult>(
    "/users/search",
    trimmed,
    canSearch,
    DEBOUNCE_MS,
  );
  const loading = books.loading || people.loading;

  // Close on outside click / Escape. Clicks inside a modal (rendered in a
  // portal) don't count, so the add-to-library modal doesn't close the list.
  useEffect(() => {
    const onMouseDown = (e: MouseEvent) => {
      const target = e.target as Element;
      if (target.closest?.('[role="dialog"]')) return;
      if (!containerRef.current?.contains(target)) setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onMouseDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onMouseDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  // Cmd/Ctrl+K, or "/" outside a text field, focuses the big search box on the
  // Search page
  useEffect(() => {
    if (!isPage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      const typing =
        !!el &&
        (el.tagName === "INPUT" ||
          el.tagName === "TEXTAREA" ||
          el.isContentEditable);
      const isK = (e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k";
      if (isK || (e.key === "/" && !typing)) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isPage]);

  const showDropdown = open && trimmed.length > 0;

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <div
          className={`pointer-events-none absolute inset-y-0 left-0 flex items-center text-muted ${
            isPage ? "pl-4" : "pl-3.5"
          }`}
        >
          <Search className={isPage ? "h-5 w-5" : "h-4 w-4"} />
        </div>
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search books, authors, or readers..."
          autoComplete="off"
          aria-label="Search books, authors, or readers"
          className={
            isPage
              ? "h-12 w-full rounded-2xl border border-line bg-surface pl-12 pr-20 text-base text-ink shadow-sm transition-all placeholder:text-muted focus:border-accent focus:outline-none focus:ring-4 focus:ring-accent/10 md:h-14"
              : "h-11 w-full rounded-2xl border border-line bg-subtle pl-10 pr-16 text-sm text-ink transition-all placeholder:text-muted focus:border-accent focus:bg-surface focus:outline-none focus:ring-4 focus:ring-accent/10"
          }
        />
        <div className="absolute inset-y-0 right-0 flex items-center gap-1 pr-2">
          {loading && (
            <Loader2 className="h-4 w-4 animate-spin text-muted" />
          )}
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          {isPage && !query && !loading && (
            <kbd className="pointer-events-none mr-2 hidden rounded-md border border-line bg-subtle px-2 py-1 text-xs font-semibold text-muted sm:inline-block">
              /
            </kbd>
          )}
        </div>
      </div>

      {/* Only hidden (not unmounted) when closed, so a row's add-to-library
          modal isn't destroyed if the list closes while it's open. */}
      <div
        className={`liquid-glass absolute left-0 right-0 top-full z-50 mt-2 max-h-[70dvh] overflow-y-auto rounded-2xl border border-line bg-surface shadow-xl ${
          showDropdown ? "" : "hidden"
        }`}
      >
        <BookSearchResults
          query={trimmed}
          minLength={MIN_QUERY_LENGTH}
          books={books}
          people={people}
        />
      </div>
    </div>
  );
}
