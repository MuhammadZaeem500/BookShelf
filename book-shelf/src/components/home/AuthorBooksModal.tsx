"use client";

import { useCallback, useEffect, useState } from "react";
import { X, Loader2, BookOpen, Plus, ChevronRight } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import { useToast } from "@/src/components/ui/Toast";
import BookCover from "@/src/components/ui/BookCover";
import { notifyLibraryUpdated } from "@/src/app/lib/events";
import { AuthorItem } from "@/src/types";

interface AuthorBook {
  id: string;
  title: string;
  author: string;
  coverUrl?: string | null;
  coverImage?: string | null;
  genre?: string | null;
  pageCount?: number | null;
  rating?: number;
}

interface AuthorBooksModalProps {
  isOpen: boolean;
  onClose: () => void;
  author: AuthorItem | null;
}

interface AuthorBooksResponse {
  data: AuthorBook[];
  meta?: { lastPage?: number; total?: number };
}

export default function AuthorBooksModal({ isOpen, onClose, author }: AuthorBooksModalProps) {
  const toast = useToast();
  const [books, setBooks] = useState<AuthorBook[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const loadBooks = useCallback(async () => {
    if (!author) return;
    try {
      setLoading(true);
      setError(null);
      const res = await fetchApi<AuthorBooksResponse | AuthorBook[]>(
        `/books/search?author=${encodeURIComponent(author.name)}&limit=100&page=1`,
      );
      const firstPage = Array.isArray(res) ? res : res?.data ?? [];
      const lastPage = Array.isArray(res) ? 1 : Math.max(1, res?.meta?.lastPage ?? 1);
      const remainingPages = await Promise.all(
        Array.from({ length: lastPage - 1 }, (_, index) =>
          fetchApi<AuthorBooksResponse | AuthorBook[]>(
            `/books/search?author=${encodeURIComponent(author.name)}&limit=100&page=${index + 2}`,
          ),
        ),
      );
      setBooks([
        ...firstPage,
        ...remainingPages.flatMap((page) =>
          Array.isArray(page) ? page : page?.data ?? [],
        ),
      ]);
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "Failed to load books";
      setError(message);
    } finally {
      setLoading(false);
    }
  }, [author]);

  useEffect(() => {
    setBooks([]);
    void loadBooks();
  }, [isOpen, loadBooks]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen, onClose]);

  const handleAddToWantToRead = async (book: AuthorBook) => {
    if (savingId) return;
    try {
      setSavingId(book.id);
      await fetchApi("/books/add", {
        method: "POST",
        body: JSON.stringify({ bookId: book.id, status: "WANT_TO_READ" }),
      });
      setBooks((prev) => prev.filter((b) => b.id !== book.id));
      toast.success("Added to Want to Read", {
        description: book.title,
        action: { label: "View list", href: "/want-to-read" },
      });
      notifyLibraryUpdated();
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "Couldn't add the book";
      toast.error("Couldn't add the book", { description: message });
    } finally {
      setSavingId(null);
    }
  };

  const handleStartReading = async (book: AuthorBook) => {
    if (savingId) return;
    try {
      setSavingId(book.id);
      await fetchApi("/books/add", {
        method: "POST",
        body: JSON.stringify({ bookId: book.id, status: "READING" }),
      });
      toast.success("Now reading", { description: book.title });
      notifyLibraryUpdated();
      onClose();
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "Couldn't start the book";
      toast.error("Couldn't start the book", { description: message });
    } finally {
      setSavingId(null);
    }
  };

  if (!isOpen || !author) return null;

  const initials = author.initials || author.name
    .split(" ")
    .map((word) => word[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-3 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="author-modal-title"
    >
      <div
        className="flex max-h-[85vh] w-[94vw] flex-col overflow-hidden rounded-2xl border border-[#E8E0D5] bg-[#FAF7F2] text-[#1A1817] shadow-2xl dark:border-[#2E2926] dark:bg-[#1D1A18] sm:max-w-xl sm:rounded-3xl md:max-w-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <header className="flex items-start justify-between gap-4 p-4 sm:p-6 border-b border-[#EFE8DF] dark:border-[#2E2926] flex-shrink-0">
          <div className="flex items-center gap-4 min-w-0 flex-1">
            <div
              className="flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-full font-bold text-white text-lg sm:text-xl"
              style={{ backgroundColor: author.bg }}
            >
              {initials}
            </div>
            <div className="min-w-0">
              <h2
                id="author-modal-title"
                className="break-words font-serif text-xl font-bold text-[#1A1817] dark:text-[#F5F2EB] sm:text-2xl"
              >
                {author.name}
              </h2>
              <p className="text-sm sm:text-base text-[#736B63] dark:text-[#A0958B] mt-1">
                {author.booksCount} book{author.booksCount !== 1 ? "s" : ""}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-10 w-10 min-h-10 min-w-10 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#736B63] transition-colors hover:bg-[#EFE8DF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A2B] dark:text-[#D4C9BE] dark:hover:bg-[#2E2926]"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </header>

        {/* Content */}
        <main className="max-h-[70vh] flex-1 overflow-y-auto p-4 sm:p-6">
          {loading ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4" aria-label="Loading books" aria-busy="true">
              {Array.from({ length: 4 }, (_, i) => (
                <div key={i} className="flex animate-pulse gap-3 rounded-xl bg-white/50 p-2 dark:bg-[#2E2926]/50">
                  <div className="h-20 w-14 shrink-0 rounded-md bg-[#E8E0D5] sm:h-24 sm:w-16 dark:bg-[#3A3430]" />
                  <div className="flex-1 space-y-3 pt-1"><div className="h-4 w-4/5 rounded bg-[#E8E0D5] dark:bg-[#3A3430]" /><div className="h-3 w-2/3 rounded bg-[#E8E0D5] dark:bg-[#3A3430]" /></div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-4">
              <p className="text-sm text-[#C85A2B]">Couldn&apos;t load books</p>
              <p className="text-xs text-[#8C837A] max-w-xs">{error}</p>
              <button
                type="button"
                onClick={loadBooks}
                className="btn btn-primary btn-sm"
              >
                Try again
              </button>
            </div>
          ) : books.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center space-y-2">
              <BookOpen className="h-12 w-12 text-[#C85A2B]/50" />
              <p className="text-sm text-[#736B63] dark:text-[#A0958B]">No books found for this author</p>
            </div>
          ) : (
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
              {books.map((book) => {
                const cover = book.coverUrl || book.coverImage || null;
                const saving = savingId === book.id;
                return (
                  <li
                    key={book.id}
                    className="flex items-start gap-3 p-2 rounded-xl bg-[#FFFFFF]/50 dark:bg-[#2E2926]/50 transition-colors hover:bg-[#EFE8DF]/50 dark:hover:bg-[#2E2926]"
                  >
                    <BookCover
                      title={book.title}
                      author={book.author}
                      src={cover}
                      className="w-14 h-20 sm:w-16 sm:h-24 shrink-0 aspect-[2/3] rounded-md"
                    />
                    <div className="min-w-0 flex-1 flex flex-col justify-between">
                      <div>
                        <p className="font-serif font-bold text-sm sm:text-base leading-snug text-[#1A1817] dark:text-[#F5F2EB] line-clamp-2">
                          {book.title}
                        </p>
                        <p className="text-xs text-[#8C837A] dark:text-[#A0958B] line-clamp-1 mt-0.5">
                          {book.author}
                        </p>
                        <div className="flex flex-wrap items-center gap-1.5 mt-1.5">
                          {book.genre && (
                            <span className="px-2 py-0.5 rounded-full bg-[#EFE8DF] dark:bg-[#2E2926] text-[#524B45] dark:text-[#D4C9BE] text-[10px] font-medium">
                              {book.genre}
                            </span>
                          )}
                          {book.rating && (
                            <span className="flex items-center gap-0.5 text-[#8C837A] dark:text-[#A0958B] text-[10px]">
                              <ChevronRight className="h-3 w-3" />
                              {book.rating}
                            </span>
                          )}
                          {book.pageCount && (
                            <span className="text-[#8C837A] dark:text-[#A0958B] text-[10px]">
                              {book.pageCount} p
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-3 pt-2 border-t border-[#EFE8DF] dark:border-[#2E2926]">
                        <button
                          type="button"
                          onClick={() => handleAddToWantToRead(book)}
                          disabled={savingId !== null}
                          aria-label={`Add ${book.title} to Want to Read`}
                          className="btn btn-secondary btn-sm flex-1 min-h-[40px] sm:min-h-[36px] sm:px-3 py-2 flex items-center justify-center gap-1.5"
                        >
                          {saving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <Plus className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Want to Read</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStartReading(book)}
                          disabled={savingId !== null}
                          aria-label={`Start reading ${book.title}`}
                          className="btn btn-primary btn-sm flex-1 min-h-[40px] sm:min-h-[36px] sm:px-3 py-2 flex items-center justify-center gap-1.5"
                        >
                          {saving ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <>
                              <BookOpen className="h-3.5 w-3.5" />
                              <span className="hidden sm:inline">Log Book</span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </main>
      </div>
    </div>
  );
}
