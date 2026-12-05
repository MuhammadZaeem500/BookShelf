"use client";

import { useState } from "react";
import { BookOpen, Loader2, Plus } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import { notifyLibraryUpdated } from "@/src/app/lib/events";
import { BookSuggestion, WantToReadBook } from "@/src/types";
import AddToLibraryModal from "@/src/components/library/AddToLibraryModal";
import WantToReadRemove from "@/src/components/library/WantToReadRemove";
import BookCover from "@/src/components/ui/BookCover";
import { useToast } from "@/src/components/ui/Toast";

interface WantToReadRowProps {
  book: WantToReadBook;
  // Called once the book is no longer on the Want to Read list
  onMoved: (bookId: string) => void;
}

// One book on the Want to Read page, with its two next steps:
// "Add to Continue Reading" or "Add to Library" (the date / rating / review
// form for books the reader has already finished).
export default function WantToReadRow({ book, onMoved }: WantToReadRowProps) {
  const toast = useToast();
  const [busy, setBusy] = useState<"reading" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const cover = book.coverImage || book.coverUrl || null;

  const suggestion: BookSuggestion = {
    key: `local-${book.id}`,
    id: book.id,
    title: book.title,
    author: book.author,
    coverImage: cover,
    isbn: book.isbn,
    genre: book.genre,
    pageCount: book.pageCount,
    userStatus: "WANT_TO_READ",
    source: "library",
  };

  const run = async (
    kind: "reading" | "remove",
    action: () => Promise<unknown>,
  ) => {
    if (busy) return;
    try {
      setBusy(kind);
      setError(null);
      await action();
      notifyLibraryUpdated();
      if (kind === "reading") {
        toast.success("Added to Continue Reading", { description: book.title });
      } else {
        toast.info("Removed from Want to Read", { description: book.title });
      }
      onMoved(book.id);
    } catch (err: any) {
      setError(err?.message || "Something went wrong. Please try again.");
      setBusy(null);
    }
  };

  const addToContinueReading = () =>
    run("reading", () =>
      fetchApi("/books/add", {
        method: "POST",
        body: JSON.stringify({ bookId: book.id, status: "READING" }),
      }),
    );

  const removeFromList = () =>
    run("remove", () => fetchApi(`/books/${book.id}`, { method: "DELETE" }));

  return (
    <div className="liquid-glass flex min-w-0 gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <BookCover
        title={book.title}
        author={book.author}
        src={cover}
        className="w-20 sm:w-24"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="line-clamp-2 font-serif text-base font-medium leading-snug text-ink">
            {book.title}
          </h3>
          <p className="line-clamp-1 text-sm text-ink-soft">{book.author}</p>
          {book.genre && (
            <span className="pill pill-neutral mt-1 min-w-0 max-w-full whitespace-normal break-words">
              {book.genre}
            </span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={addToContinueReading}
            disabled={busy !== null}
            className="btn btn-primary btn-sm"
          >
            {busy === "reading" ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <BookOpen className="h-3.5 w-3.5" />
            )}
            Add to Continue Reading
          </button>
          <button
            type="button"
            onClick={() => setShowModal(true)}
            disabled={busy !== null}
            className="btn btn-secondary btn-sm"
          >
            <Plus className="h-3.5 w-3.5" />
            Add to Library
          </button>
          <WantToReadRemove
            title={book.title}
            busy={busy !== null}
            onConfirm={removeFromList}
          />
        </div>

        {error && (
          <p className="text-xs text-danger" role="alert">
            {error}
          </p>
        )}
      </div>

      {showModal && (
        <AddToLibraryModal
          book={suggestion}
          onClose={() => setShowModal(false)}
          onAdded={() => {
            setShowModal(false);
            toast.success("Added to your library", {
              description: book.title,
              action: { label: "View library", href: "/library" },
            });
            onMoved(book.id);
          }}
        />
      )}
    </div>
  );
}
