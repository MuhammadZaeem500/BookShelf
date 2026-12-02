"use client";

import { useEffect, useRef, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import { BookSuggestion } from "@/src/types";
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
  const [results, setResults] = useState<BookSuggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [searchFailed, setSearchFailed] = useState(false);
  const [open, setOpen] = useState(false);

  const trimmed = query.trim();
  const canSearch = trimmed.length >= MIN_QUERY_LENGTH;

  // Debounced type-ahead. The previous request is aborted whenever the text
  // changes so a slow response can never overwrite newer results.
  useEffect(() => {
    if (!canSearch) {
      setResults([]);
      setLoading(false);
      setSearched(false);
      setSearchFailed(false);
      return;
    }

    setLoading(true);
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const data = await fetchApi<BookSuggestion[]>(
          `/books/suggest?q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal },
        );
        if (controller.signal.aborted) return;
        setResults(Array.isArray(data) ? data : []);
        setSearchFailed(false);
      } catch (err: any) {
        if (err?.name === "AbortError" || controller.signal.aborted) return;
        setResults([]);
        setSearchFailed(true);
      }
      setSearched(true);
      setLoading(false);
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [trimmed, canSearch]);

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

  // Cmd/Ctrl+K focuses the big search box on the Search page
  useEffect(() => {
    if (!isPage) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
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
          className={`absolute inset-y-0 left-0 flex items-center pointer-events-none text-[#8C837A] ${
            isPage ? "pl-4" : "pl-3.5"
          }`}
        >
          <Search className={isPage ? "w-5 h-5" : "w-4 h-4"} />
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
          placeholder="Search books, authors, or ISBN..."
          autoComplete="off"
          aria-label="Search books"
          className={
            isPage
              ? "w-full pl-12 pr-14 py-3.5 bg-[#FAF7F2] border border-[#E8E0D5] rounded-2xl text-base text-[#1A1817] placeholder-[#A0958B] focus:outline-none focus:ring-2 focus:ring-[#C85A2B]/40 focus:border-[#C85A2B] transition-all"
              : "w-full pl-10 pr-9 py-2.5 bg-[#F2EAE0]/70 border border-[#E8DFC8]/60 rounded-2xl text-sm text-[#1A1817] placeholder-[#A0958B] focus:outline-none focus:ring-2 focus:ring-[#C85A2B]/40 focus:border-[#C85A2B] transition-all"
          }
        />
        <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none">
          {loading ? (
            <Loader2 className="w-4 h-4 animate-spin text-[#8C837A]" />
          ) : (
            isPage && (
              <kbd className="hidden sm:inline-block px-2 py-1 text-xs font-semibold text-[#8C837A] bg-[#EFE8DF] rounded-md border border-[#E0D8CE]">
                ⌘K
              </kbd>
            )
          )}
        </div>
      </div>

      {/* Only hidden (not unmounted) when closed, so a row's add-to-library
          modal isn't destroyed if the list closes while it's open. */}
      <div
        className={`absolute left-0 right-0 top-full mt-2 z-50 max-h-[70vh] overflow-y-auto bg-[#FAF7F2] dark:bg-[#1D1A18] border border-[#E8E0D5] dark:border-[#2E2926] rounded-2xl shadow-xl ${
          showDropdown ? "" : "hidden"
        }`}
      >
        <BookSearchResults
          query={trimmed}
          minLength={MIN_QUERY_LENGTH}
          results={results}
          loading={loading}
          searched={searched}
          failed={searchFailed}
        />
      </div>
    </div>
  );
}
