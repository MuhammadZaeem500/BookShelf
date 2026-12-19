"use client";

import { useEffect, useState } from "react";
import { BookOpen, Loader2, Plus } from "lucide-react";
import ReadingPriorityModal from "@/components/library/ReadingPriorityModal";
import { fetchApi } from "@/lib/api";
import { notifyLibraryUpdated } from "@/lib/events";
import { BookSuggestion, WantToReadBook } from "@/types";
import AddToLibraryModal from "@/components/library/AddToLibraryModal";
import WantToReadRemove from "@/components/library/WantToReadRemove";
import BookCover from "@/components/ui/BookCover";
import { useToast } from "@/components/ui/Toast";
import { useAuth } from "@/context/AuthContext";
import type { ReadingPriority } from "@/components/library/ReadingPriorityModal";

interface WantToReadRowProps {
  book: WantToReadBook;
  // Called once the book is no longer on the Want to Read list
  onMoved: (bookId: string) => void;
}

// One book on the Want to Read page, with its two next steps:
// "Add to Continue Reading" or "Add to Library" (the date / rating / review
// form for books the reader has already finished).
export default function WantToReadRow({ book, onMoved, coverPriority = false }: WantToReadRowProps & { coverPriority?: boolean }) {
  const toast = useToast();
  const { user } = useAuth();
  const [busy, setBusy] = useState<"reading" | "remove" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [priorityOpen, setPriorityOpen] = useState(false);
  const [priority, setPriority] = useState<ReadingPriority | null>(null);
  const [priorityNote, setPriorityNote] = useState("");

  useEffect(() => {
    const key = `bookshelf:priority:${user?.id || "anonymous"}:${book.id}`;
    try {
      const saved = JSON.parse(localStorage.getItem(key) || "null");
      if (saved?.priority) setPriority(saved.priority);
      setPriorityNote(typeof saved?.note === "string" ? saved.note : "");
    } catch {
      setPriority(null);
      setPriorityNote("");
    }
  }, [book.id, user?.id]);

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
      <div className="shrink-0"><BookCover
        title={book.title}
        author={book.author}
        src={cover}
        priority={coverPriority}
        className="w-20 sm:w-24"
      /></div>

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="min-w-0 space-y-1">
          <h2 className="line-clamp-2 cursor-pointer font-serif text-base font-medium leading-snug text-ink">
            {book.title}
          </h2>
          <p className="line-clamp-1 text-sm text-ink-soft">{book.author}</p>
          {(priority || priorityNote) && (
            <div className="flex min-w-0 flex-wrap items-center gap-2 pt-1">
              {priority && <span className="pill pill-want">{priority}</span>}
              {priorityNote && <p className="min-w-0 break-words text-xs text-ink-soft">{priorityNote}</p>}
            </div>
          )}
          {book.genre && (
            <span className="pill pill-neutral mt-1 min-w-0 max-w-full whitespace-normal break-words">
              {book.genre}
            </span>
          )}
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => setPriorityOpen(true)} className="btn btn-secondary btn-sm">Set Priority</button>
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

      <ReadingPriorityModal
        isOpen={priorityOpen}
        onClose={() => setPriorityOpen(false)}
        bookId={book.id}
        userId={user?.id}
        initialPriority={priority || "Soon"}
        initialNote={priorityNote}
        onSaved={(nextPriority, nextNote) => {
          setPriority(nextPriority);
          setPriorityNote(nextNote);
          toast.success("Reading priority saved");
        }}
      />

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
