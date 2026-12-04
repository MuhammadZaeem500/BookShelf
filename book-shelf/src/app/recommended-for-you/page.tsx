"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import RecommendedRow from "@/src/components/recommended/RecommendedRow";
import { RecommendedBook } from "@/src/types";

const PAGE_LIMIT = 30;

// The full "Recommended for You" list. The homepage only previews a few and
// links here with "See all".
export default function RecommendedPage() {
  const [books, setBooks] = useState<RecommendedBook[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadFailed, setLoadFailed] = useState<boolean>(false);

  const loadBooks = useCallback(async () => {
    try {
      setLoading(true);
      setLoadFailed(false);
      const res = await fetchApi<RecommendedBook[]>(
        `/books/recommended?limit=${PAGE_LIMIT}`,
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
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadBooks();
  }, [loadBooks]);

  return (
    <div className="w-full max-w-4xl mx-auto p-4 sm:p-6 space-y-6 text-[#1A1817] dark:text-[#F5F2EB] bg-[#FAF7F2] dark:bg-[#141211]">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1A1817] dark:text-[#F5F2EB]">
            Recommended for You
          </h1>
          <p className="text-sm text-[#736B63]">
            Based on the authors and genres you read.
          </p>
        </div>
        <Link
          href="/want-to-read"
          className="text-sm font-medium text-[#C85A2B] hover:underline whitespace-nowrap"
        >
          Your Want to Read list →
        </Link>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#C85A2B]" />
          <p className="text-xs text-[#8C837A]">Finding books for you...</p>
        </div>
      ) : loadFailed ? (
        <div className="p-10 text-center space-y-3 bg-[#FAF7F2] border border-[#EFE8DF] rounded-3xl">
          <p className="text-sm text-red-600">
            Couldn&apos;t load your recommendations.
          </p>
          <button
            type="button"
            onClick={loadBooks}
            className="px-4 py-2 rounded-full bg-[#C85A2B] hover:bg-[#b04d23] text-white text-xs font-semibold cursor-pointer"
          >
            Try again
          </button>
        </div>
      ) : books.length === 0 ? (
        <div className="p-12 text-center bg-[#FAF7F2] border border-[#EFE8DF] rounded-3xl space-y-2">
          <h3 className="font-serif font-bold text-lg text-[#1A1817]">
            No new recommendations right now
          </h3>
          <p className="text-xs text-[#736B63]">
            Start or finish a few books and check back, or{" "}
            <Link href="/search" className="text-[#C85A2B] hover:underline">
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
    </div>
  );
}
