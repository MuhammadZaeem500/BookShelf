"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Loader2 } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import { LIBRARY_UPDATED_EVENT } from "@/src/app/lib/events";
import WantToReadRow from "@/src/components/library/WantToReadRow";
import { WantToReadBook, WantToReadResponse } from "@/src/types";

// Every book the reader saved for later (for example with the + on
// "Recommended for You"), each with a next step.
export default function WantToReadPage() {
  const [books, setBooks] = useState<WantToReadBook[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadFailed, setLoadFailed] = useState<boolean>(false);

  const loadBooks = useCallback(async (showSpinner: boolean) => {
    try {
      if (showSpinner) setLoading(true);
      // limit=0 asks for the whole list
      const res = await fetchApi<WantToReadResponse>(
        "/books/want-to-read?limit=0",
      );
      setBooks(res?.books ?? []);
      setLoadFailed(false);
    } catch (err) {
      console.error("Failed to load the Want to Read list:", err);
      setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadBooks(true);

    // A book was added from somewhere else (e.g. the search bar)
    const refresh = () => loadBooks(false);
    window.addEventListener(LIBRARY_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, refresh);
  }, [loadBooks]);

  // The row already finished its request; drop it right away instead of
  // waiting for the list to reload.
  const handleMoved = (bookId: string) =>
    setBooks((prev) => prev.filter((book) => book.id !== bookId));

  return (
    <div className="w-full max-w-4xl mx-auto p-4 sm:p-6 space-y-6 text-[#1A1817] dark:text-[#F5F2EB] bg-[#FAF7F2] dark:bg-[#141211]">
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <Bookmark className="w-6 h-6 text-[#C85A2B]" />
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1A1817] dark:text-[#F5F2EB]">
            Want to Read
          </h1>
        </div>
        <p className="text-sm text-[#736B63]">
          {loading
            ? "Loading your list..."
            : `${books.length} ${books.length === 1 ? "book" : "books"} saved for later`}
        </p>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#C85A2B]" />
          <p className="text-xs text-[#8C837A]">Loading your list...</p>
        </div>
      ) : loadFailed ? (
        <div className="p-10 text-center text-sm text-red-600 bg-[#FAF7F2] border border-[#EFE8DF] rounded-3xl">
          Couldn&apos;t load your Want to Read list. Please try again.
        </div>
      ) : books.length === 0 ? (
        <div className="p-12 text-center bg-[#FAF7F2] border border-[#EFE8DF] rounded-3xl space-y-2">
          <h3 className="font-serif font-bold text-lg text-[#1A1817]">
            Your list is empty
          </h3>
          <p className="text-xs text-[#736B63]">
            Press + on a recommended book, or{" "}
            <Link href="/search" className="text-[#C85A2B] hover:underline">
              search for a book
            </Link>{" "}
            to save it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {books.map((book) => (
            <WantToReadRow key={book.id} book={book} onMoved={handleMoved} />
          ))}
        </div>
      )}
    </div>
  );
}
