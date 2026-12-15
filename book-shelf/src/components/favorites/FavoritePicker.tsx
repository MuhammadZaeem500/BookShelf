"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Heart, Loader2, Search, X } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { notifyFavoritesUpdated } from "@/lib/events";
import { useTypeAhead } from "@/hooks/useTypeAhead";
import { BookSuggestion } from "@/types";
import BookCover from "@/components/ui/BookCover";
import { useToast } from "@/components/ui/Toast";

const MIN_QUERY_LENGTH = 2;

interface PickRow {
  id: string;
  title: string;
  author: string;
  cover?: string | null;
}

// What GET /users/me/diary returns (finished books, grouped by date)
interface DiaryGroup {
  books: {
    bookId?: string;
    title: string;
    author: string;
    coverUrl?: string | null;
  }[];
}

interface FavoritePickerProps {
  // Books that are already favorites when the picker opens
  favoriteIds: string[];
  onClose: () => void;
  // Called after every add / remove, so the page behind can reload
  onChanged: () => void;
}

// Add or remove favorites. With nothing typed it offers the books the reader
// has finished; typing searches the books in Bookshelf.
export default function FavoritePicker({
  favoriteIds,
  onClose,
  onChanged,
}: FavoritePickerProps) {
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [mounted, setMounted] = useState(false);
  const [query, setQuery] = useState("");
  const [ids, setIds] = useState<Set<string>>(new Set(favoriteIds));
  const [busyId, setBusyId] = useState<string | null>(null);
  const [finished, setFinished] = useState<PickRow[]>([]);
  const [finishedLoading, setFinishedLoading] = useState(true);

  const trimmed = query.trim();
  const searching = trimmed.length >= MIN_QUERY_LENGTH;
  const search = useTypeAhead<BookSuggestion>(
    "/books/suggest",
    trimmed,
    searching,
  );

  useEffect(() => {
    setMounted(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  useEffect(() => {
    if (mounted) inputRef.current?.focus();
  }, [mounted]);

  // Quick picks: finished books
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const groups = await fetchApi<DiaryGroup[]>("/users/me/diary");
        if (cancelled) return;
        const seen = new Set<string>();
        const rows: PickRow[] = [];
        for (const group of Array.isArray(groups) ? groups : []) {
          for (const book of group.books ?? []) {
            if (!book.bookId || seen.has(book.bookId)) continue;
            seen.add(book.bookId);
            rows.push({
              id: book.bookId,
              title: book.title,
              author: book.author,
              cover: book.coverUrl,
            });
          }
        }
        setFinished(rows);
      } catch (err) {
        console.error("Failed to load finished books:", err);
      } finally {
        if (!cancelled) setFinishedLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const toggle = async (row: PickRow) => {
    if (busyId) return;
    const isFavorite = ids.has(row.id);
    try {
      setBusyId(row.id);
      if (isFavorite) {
        await fetchApi(`/users/me/favorites/${row.id}`, { method: "DELETE" });
      } else {
        await fetchApi("/users/me/favorites", {
          method: "POST",
          body: JSON.stringify({ bookId: row.id }),
        });
      }
      setIds((prev) => {
        const next = new Set(prev);
        if (isFavorite) next.delete(row.id);
        else next.add(row.id);
        return next;
      });
      notifyFavoritesUpdated();
      onChanged();
      toast.success(
        isFavorite ? "Removed from favorites" : "Added to favorites",
        { description: row.title },
      );
    } catch (err: any) {
      toast.error(
        isFavorite ? "Couldn't remove the book" : "Couldn't add the book",
        { description: err?.message || "Please try again." },
      );
    } finally {
      setBusyId(null);
    }
  };

  // Only books already in Bookshelf have an id, so only they can be favorites
  const searchRows: PickRow[] = search.results
    .filter((b): b is BookSuggestion & { id: string } => Boolean(b.id))
    .map((b) => ({
      id: b.id,
      title: b.title,
      author: b.author,
      cover: b.coverImage,
    }));

  const rows = searching ? searchRows : finished;
  const loading = searching
    ? search.loading && searchRows.length === 0
    : finishedLoading;

  let emptyText: string | null = null;
  if (!loading && rows.length === 0) {
    emptyText = searching
      ? search.failed
        ? "Couldn't reach the server. Please try again."
        : `No books in Bookshelf match “${trimmed}”.`
      : "You haven't finished any books yet. Search above to find one.";
  }

  if (!mounted) return null;

  return createPortal(
    <div
      className="sheet-backdrop fixed inset-0 z-[100] flex items-end justify-center bg-scrim/40 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="favorite-picker-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="liquid-glass sheet-panel flex max-h-[85dvh] w-full max-w-[calc(100vw-1.5rem)] flex-col rounded-b-none rounded-t-2xl border border-line bg-surface shadow-2xl sm:max-w-lg sm:rounded-2xl">
        <div className="flex items-start justify-between gap-3 p-5 pb-3">
          <div className="min-w-0">
            <h2
              id="favorite-picker-title"
              className="font-serif text-xl font-semibold tracking-tight text-ink md:text-2xl"
            >
              Choose your favorites
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Pick books to pin on your profile.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="btn btn-ghost shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-5 pb-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
            <input
              ref={inputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search books by title or author..."
              aria-label="Search books"
              autoComplete="off"
              className="field min-h-11 pl-10"
            />
          </div>
          <p className="meta mt-2">
            {searching ? "Search results" : "Books you've finished"}
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto border-t border-line">
          {loading ? (
            <ul
              aria-busy="true"
              aria-label="Loading books"
              className="divide-y divide-line"
            >
              {[0, 1, 2].map((i) => (
                <li key={i} className="flex items-center gap-3 p-3 px-5">
                  <div className="skeleton aspect-[2/3] w-10 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="skeleton h-4 w-3/4" />
                    <div className="skeleton h-3 w-1/2" />
                  </div>
                </li>
              ))}
            </ul>
          ) : emptyText ? (
            <p className="px-5 py-8 text-center text-sm text-muted">
              {emptyText}
            </p>
          ) : (
            <ul className="divide-y divide-line">
              {rows.map((row) => {
                const isFavorite = ids.has(row.id);
                const busy = busyId === row.id;
                return (
                  <li
                    key={row.id}
                    className="flex min-w-0 items-center gap-3 p-3 px-5"
                  >
                    <BookCover
                      title={row.title}
                      author={row.author}
                      src={row.cover}
                      compact
                      className="w-10"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 font-serif text-sm font-medium leading-snug text-ink">
                        {row.title}
                      </p>
                      <p className="line-clamp-1 text-xs text-ink-soft">
                        {row.author}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggle(row)}
                      disabled={busyId !== null}
                      aria-pressed={isFavorite}
                      aria-label={`${isFavorite ? "Remove" : "Add"} ${row.title} ${isFavorite ? "from" : "to"} favorites`}
                      className={`btn btn-sm shrink-0 ${
                        isFavorite ? "btn-danger-ghost" : "btn-primary"
                      }`}
                    >
                      {busy ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <Heart
                          className={`h-3.5 w-3.5 ${isFavorite ? "fill-current" : ""}`}
                        />
                      )}
                      {isFavorite ? "Remove" : "Add"}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="border-t border-line p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            onClick={onClose}
            className="btn btn-secondary w-full"
          >
            Done
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
