"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Loader2 } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { LIBRARY_UPDATED_EVENT } from "@/lib/events";
import WantToReadRow from "@/components/library/WantToReadRow";
import AddBookModal from "@/components/library/AddBookModal";
import { WantToReadBook, WantToReadResponse } from "@/types";

// Every book the reader saved for later (for example with the + on
// "Recommended for You"), each with a next step.
export default function WantToReadPage() {
  const [books, setBooks] = useState<WantToReadBook[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [loadFailed, setLoadFailed] = useState<boolean>(false);
  const [addOpen, setAddOpen] = useState(false);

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
    const openAddBook = () => setAddOpen(true);
    window.addEventListener("bookshelf:open-add-want-to-read", openAddBook);
    return () => {
      window.removeEventListener(LIBRARY_UPDATED_EVENT, refresh);
      window.removeEventListener("bookshelf:open-add-want-to-read", openAddBook);
    };
  }, [loadBooks]);

  // The row already finished its request; drop it right away instead of
  // waiting for the list to reload.
  const handleMoved = (bookId: string) =>
    setBooks((prev) => prev.filter((book) => book.id !== bookId));

  return (
    <div className="w-full max-w-4xl mx-auto bg-transparent p-4 sm:p-6 space-y-6 text-ink dark:text-ink">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          <Bookmark className="w-6 h-6 text-accent" />
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink dark:text-ink">
            Want to Read
          </h1>
        </div>
        <p className="text-sm text-ink-soft">
          {loading
            ? "Loading your list..."
            : `${books.length} ${books.length === 1 ? "book" : "books"} saved for later`}
        </p>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
          <p className="text-xs text-muted">Loading your list...</p>
        </div>
      ) : loadFailed ? (
        <div className="liquid-glass bg-transparent p-10 text-center text-sm text-danger border border-line rounded-3xl">
          Couldn&apos;t load your Want to Read list. Please try again.
        </div>
      ) : books.length === 0 ? (
        <div className="liquid-glass bg-transparent p-12 text-center border border-line rounded-3xl space-y-2">
          <h2 className="font-serif font-bold text-lg text-ink">
            Your list is empty
          </h2>
          <p className="text-xs text-ink-soft">
            Press + on a recommended book, or{" "}
            <Link href="/search" className="text-accent underline hover:no-underline">
              search for a book
            </Link>{" "}
            to save it here.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4">
          {books.map((book, index) => (
            <WantToReadRow key={book.id} book={book} onMoved={handleMoved} coverPriority={index < 3} />
          ))}
        </div>
      )}
      <AddBookModal isOpen={addOpen} onClose={() => setAddOpen(false)} onBookAdded={() => { setAddOpen(false); loadBooks(false); window.dispatchEvent(new Event(LIBRARY_UPDATED_EVENT)); }} />
    </div>
  );
}
