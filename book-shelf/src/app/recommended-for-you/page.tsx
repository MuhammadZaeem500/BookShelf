"use client";

import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import RecommendationTuningModal from "@/components/recommended/RecommendationTuningModal";
import { fetchApi } from "@/lib/api";
import RecommendedRow from "@/components/recommended/RecommendedRow";
import { RecommendedBook } from "@/types";

const PAGE_LIMIT = 30;
const RECOMMENDATIONS_TIMEOUT_MS = 20000;

// The full "Recommended for You" list. The homepage only previews a few and
// links here with "See all".
export default function RecommendedPage() {
  const { token } = useAuth();
  const [books, setBooks] = useState<RecommendedBook[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadFailed, setLoadFailed] = useState<boolean>(false);
  const [tuningOpen, setTuningOpen] = useState(false);

  const loadBooks = useCallback(async () => {
    try {
      setLoading(true);
      setLoadFailed(false);
      const res = await fetchApi<RecommendedBook[]>(
        `/books/recommended?limit=${PAGE_LIMIT}`,
        // A cold or stalled server must end in the retry state, not a spinner
        { timeoutMs: RECOMMENDATIONS_TIMEOUT_MS },
      );
      setBooks(Array.isArray(res) ? res : []);
    } catch (err) {
      console.error("Failed to load recommendations:", err);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadBooks();
  }, [token, loadBooks]);

  // Personalized only when at least one book matches the reader's authors or
  // genres. Otherwise this is the starter list, and is labelled as such.
  // A list is the starter list only when the server says no book matched. A
  // response without the flag (an older backend) keeps the personalized label.
  const personalized = !(books.length > 0 && books.every((book) => book.matchesTaste === false));

  return (
    <div className="w-full max-w-4xl mx-auto bg-transparent p-4 sm:p-6 space-y-6 text-ink dark:text-ink">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink dark:text-ink">
            {personalized ? "Recommended for You" : "Popular on BookShelf"}
          </h1>
          <p className="text-sm text-ink-soft">
            {personalized
              ? "Based on the authors and genres you read."
              : "Popular books while we learn your taste. Log a few books to personalize this list."}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => setTuningOpen(true)} className="btn btn-secondary btn-sm">Tune Recommendations</button>
          <Link href="/want-to-read" className="max-w-full text-sm font-medium text-accent hover:underline">Your Want to Read list →</Link>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
          <p className="text-xs text-muted">Finding books for you...</p>
        </div>
      ) : loadFailed ? (
        <div className="liquid-glass bg-transparent p-10 text-center space-y-3 border border-line rounded-3xl">
          <p className="text-sm text-danger">
            Couldn&apos;t load your recommendations.
          </p>
          <button
            type="button"
            onClick={loadBooks}
            className="px-4 py-2 rounded-full bg-accent hover:bg-accent-hover text-on-accent text-xs font-semibold cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : books.length === 0 ? (
        <div className="liquid-glass bg-transparent p-12 text-center border border-line rounded-3xl space-y-2">
          <h3 className="font-serif font-bold text-lg text-ink">
            No new recommendations right now
          </h3>
          <p className="text-xs text-ink-soft">
            Start or finish a few books and check back, or{" "}
            <Link href="/search" className="text-accent hover:underline">
              search for a book
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {books.map((book) => (
            <RecommendedRow key={book.id} book={book} />
          ))}
        </div>
      )}
      <RecommendationTuningModal isOpen={tuningOpen} onClose={() => setTuningOpen(false)} onSaved={loadBooks} />
    </div>
  );
}
