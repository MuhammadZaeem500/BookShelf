"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { Check, Loader2, Plus, Sparkles } from "lucide-react";
import { fetchApi } from "@/lib/api";
import {
  LIBRARY_UPDATED_EVENT,
  notifyLibraryUpdated,
} from "@/lib/events";
import { RecommendedBook } from "@/types";
import BookCover from "@/components/ui/BookCover";
import { useToast } from "@/components/ui/Toast";

const SIDEBAR_LIMIT = 5;

// A short "Recommended for You" list for the right sidebar. The full list,
// with more books, is on the /recommended page ("See all").
export default function RecommendedSideCard() {
  const { token } = useAuth();
  const toast = useToast();
  const [books, setBooks] = useState<RecommendedBook[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = useCallback(async (showSpinner: boolean) => {
    try {
      if (showSpinner) setLoading(true);
      const res = await fetchApi<RecommendedBook[]>(
        `/books/recommended?limit=${SIDEBAR_LIMIT}`,
        { suppressError: true },
      );
      setBooks(Array.isArray(res) ? res : []);
      setFailed(!Array.isArray(res));
    } catch (err) {
      console.error("Failed to load sidebar recommendations:", err);
      setBooks([]);
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    load(true);
    // A book was added or removed somewhere else: the picks change with it
    const refresh = () => load(false);
    window.addEventListener(LIBRARY_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, refresh);
  }, [load]);

  const save = async (book: RecommendedBook) => {
    if (savingId) return;
    try {
      setSavingId(book.id);
      await fetchApi("/books/add", {
        method: "POST",
        body: JSON.stringify({ bookId: book.id, status: "WANT_TO_READ" }),
      });
      // Drop it right away; the event below then reloads the list
      setBooks((prev) => prev.filter((b) => b.id !== book.id));
      toast.success("Added to Want to Read", {
        description: book.title,
        action: { label: "View list", href: "/want-to-read" },
      });
      notifyLibraryUpdated();
    } catch (err: any) {
      toast.error("Couldn't add the book", {
        description: err?.message || "Please try again.",
      });
    } finally {
      setSavingId(null);
    }
  };

  return (
    <section
      aria-labelledby="recommended-side-title"
      className="liquid-glass rounded-2xl border border-line bg-surface p-5"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3
          id="recommended-side-title"
          className="flex items-center gap-2 text-lg font-semibold tracking-tight text-ink"
        >
          <Sparkles className="h-4 w-4 text-accent" />
            
        </h3>
        <Link
          href="/recommended-for-you"
          className="max-w-full text-sm font-semibold text-accent hover:underline"
        >
          See all →
        </Link>
      </div>

      {loading ? (
        <ul aria-busy="true" aria-label="Loading recommendations" className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <li key={i} className="flex items-center gap-3">
              <div className="skeleton aspect-2/3 w-10 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-3/4" />
                <div className="skeleton h-3 w-1/2" />
              </div>
            </li>
          ))}
        </ul>
      ) : failed ? (
        <div className="space-y-2 py-2 text-center">
          <p className="text-sm text-danger">Couldn&apos;t load picks.</p>
          <button
            type="button"
            onClick={() => load(true)}
            className="btn btn-secondary btn-sm"
          >
            Try again
          </button>
        </div>
      ) : books.length === 0 ? (
          <div className="space-y-2 py-2 text-sm text-ink-soft">
            <p>Add books to your shelf to get personalized recommendations.</p>
            <Link href="/search" className="font-semibold text-accent hover:underline">
              Find a book →
            </Link>
          </div>
      ) : (
        <ul className="space-y-1">
          {books.map((book) => {
            const cover = book.coverImage || book.coverUrl || null;
            const saving = savingId === book.id;
            return (
              <li
                key={book.id}
                className="flex min-w-0 items-center gap-3 rounded-xl p-1.5 transition-colors hover:bg-subtle"
              >
                <BookCover
                  title={book.title}
                  author={book.author}
                  src={cover}
                  compact
                  className="w-10"
                />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 font-serif text-sm font-medium leading-snug text-ink">
                    {book.title}
                  </p>
                  <p className="line-clamp-1 text-xs text-ink-soft">
                    {book.author}
                  </p>
                  {book.genre && (
                    <p className="meta mt-0.5 line-clamp-1">{book.genre}</p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => save(book)}
                  disabled={savingId !== null}
                  aria-label={`Add ${book.title} to Want to Read`}
                  title="Add to Want to Read"
                  className="btn btn-secondary h-10 w-10 shrink-0 rounded-full p-0"
                >
                  {saving ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
