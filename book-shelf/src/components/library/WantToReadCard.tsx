"use client";

import Image from "next/image";
import { useState } from "react";
import { Trash2, Plus, Bookmark, X, Loader2 } from "lucide-react";
import { EnhancedWantToReadProps } from "@/types";
import { fetchApi } from "@/lib/api";

export default function WantToReadCard({
  totalCount,
  books: initialBooks,
  isLoading = false,
  onBookClick,
  onRemoveBook,
  onAddClick,
}: EnhancedWantToReadProps) {
  const [books, setBooks] = useState<any[]>(initialBooks);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [loadingAll, setLoadingAll] = useState<boolean>(false);

  const handleRemove = async (e: React.MouseEvent, bookId: string) => {
    e.stopPropagation();
    if (deletingId || !onRemoveBook) return;

    setDeletingId(bookId);
    try {
      await onRemoveBook(bookId);
      setBooks((prev) => prev.filter((b) => b.id !== bookId));
    } finally {
      setDeletingId(null);
    }
  };

  const handleSeeAllClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsModalOpen(true);

    try {
      setLoadingAll(true);
      const res = await fetchApi<any>("/books/want-to-read?limit=100");
      if (res && Array.isArray(res.books)) {
        setBooks(res.books);
      }
    } catch (err) {
      console.error("Failed to fetch full wishlist:", err);
    } finally {
      setLoadingAll(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-surface border border-line rounded-3xl p-5 space-y-4 animate-pulse">
        <div className="flex items-center justify-between">
          <div className="h-6 w-28 bg-subtle rounded-md" />
          <div className="h-4 w-12 bg-subtle rounded-md" />
        </div>
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="w-10 h-14 bg-subtle rounded-md shrink-0" />
              <div className="space-y-2 flex-1">
                <div className="h-4 w-3/4 bg-subtle rounded-md" />
                <div className="h-3 w-1/2 bg-subtle rounded-md" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="liquid-glass bg-surface border border-line rounded-3xl p-5 space-y-4 shadow-xs">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bookmark className="w-4 h-4 text-accent" />
            <h2 className="font-serif font-bold text-xl text-ink">
              Want to Read
            </h2>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 bg-subtle text-accent rounded-full">
            {totalCount} {totalCount === 1 ? "book" : "books"}
          </span>
        </div>

        {/* Book List / Empty State */}
        {initialBooks.length === 0 ? (
          <div className="py-8 px-4 text-center space-y-3 bg-subtle rounded-2xl border border-dashed border-line">
            <p className="text-sm font-medium text-ink-soft">
              Your reading list is empty.
            </p>
            <p className="text-xs text-muted">
              Save books you want to read next!
            </p>
            {onAddClick && (
              <button
                type="button"
                onClick={onAddClick}
                className="inline-flex min-h-9 shrink-0 items-center gap-1.5 whitespace-nowrap px-3 py-1.5 bg-accent hover:bg-accent-hover text-on-accent rounded-xl text-xs font-semibold transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add First Book
              </button>
            )}
          </div>
        ) : (
          <div className="max-h-64 overflow-y-auto space-y-3 pr-1 scrollbar-thin scrollbar-thumb-line scrollbar-track-transparent">
            {initialBooks.slice(0, 3).map((book) => (
              <div
                key={book.id}
                role="button"
                tabIndex={0}
                onClick={() => onBookClick?.(book.id)}
                onKeyDown={(e) => {
                  // Only handle keys pressed on the row itself, not on the
                  // nested remove button.
                  if (e.target !== e.currentTarget) return;
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    onBookClick?.(book.id);
                  }
                }}
                className={`flex items-center justify-between gap-3 p-2 rounded-xl transition-all group cursor-pointer hover:bg-subtle ${
                  deletingId === book.id ? "opacity-40 pointer-events-none" : ""
                }`}
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <BookCover
                    coverUrl={book.coverUrl}
                    fallbackGradient={book.coverGradient}
                    title={book.title}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-serif font-bold text-sm text-ink truncate group-hover:text-accent transition-colors">
                      {book.title}
                    </p>
                    <p className="text-xs text-ink-soft truncate">{book.author}</p>
                  </div>
                </div>

                {onRemoveBook && (
                  <button
                    type="button"
                    onClick={(e) => handleRemove(e, book.id)}
                    title="Remove from Want to Read"
                    className="p-1.5 text-muted hover:text-danger hover:bg-danger-soft rounded-lg transition-colors opacity-0 group-hover:opacity-100 shrink-0 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Footer link */}
        {totalCount > 3 && (
          <div className="pt-1 text-center border-t border-line">
            <button
              type="button"
              onClick={handleSeeAllClick}
              className="text-xs font-semibold text-accent hover:underline cursor-pointer"
            >
              See all {totalCount} books →
            </button>
          </div>
        )}
      </div>

      {/* Complete List Modal / Drawer with Scrollbar */}
      {isModalOpen && (
        <div className="fixed inset-0 bg-scrim/40 z-50 flex items-center justify-center p-4">
          <div className="bg-surface rounded-3xl w-full max-w-[calc(100vw-2rem)] sm:max-w-lg p-4 sm:p-6 space-y-4 shadow-xl flex flex-col max-h-[85dvh] min-h-[350px] overflow-y-auto">
            <div className="flex items-center justify-between border-b pb-3 border-line shrink-0">
              <div className="flex items-center gap-2">
                <Bookmark className="w-5 h-5 text-accent" />
                <h2 className="font-serif font-bold text-xl text-ink">
                  Want to Read Wishlist ({totalCount})
                </h2>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-muted hover:text-ink-soft p-1 rounded-full hover:bg-subtle transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Book List Container */}
            <div className="flex-1 overflow-y-auto space-y-3 pr-2 divide-y divide-gray-100 scrollbar-thin scrollbar-thumb-gray-200 scrollbar-track-transparent">
              {loadingAll ? (
                <div className="flex flex-col items-center justify-center py-24 space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-accent" />
                  <p className="text-xs text-muted">Loading all books...</p>
                </div>
              ) : books.length === 0 ? (
                <p className="text-center text-xs text-muted py-12">
                  No books found in your wishlist.
                </p>
              ) : (
                books.map((book) => (
                  <div
                    key={`modal-${book.id}`}
                    className="pt-3 flex items-center justify-between gap-4 first:pt-0"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      <BookCover
                        coverUrl={book.coverUrl}
                        fallbackGradient={book.coverGradient}
                        title={book.title}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="font-serif font-bold text-sm text-ink truncate">
                          {book.title}
                        </p>
                        <p className="text-xs text-muted truncate">{book.author}</p>
                      </div>
                    </div>

                    {onRemoveBook && (
                      <button
                        type="button"
                        onClick={(e) => handleRemove(e, book.id)}
                        title="Remove from Want to Read"
                        className="p-2 text-muted hover:text-danger hover:bg-danger-soft rounded-xl transition-colors shrink-0 cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

function BookCover({
  coverUrl,
  fallbackGradient,
  title,
}: {
  coverUrl?: string | null;
  fallbackGradient?: string;
  title: string;
}) {
  const [imageError, setImageError] = useState(false);

  if (coverUrl && !imageError) {
    return (
      <div className="w-14 h-20 relative rounded-md overflow-hidden shrink-0 shadow-2xs border border-black/10">
        <Image
          src={coverUrl}
          alt={title}
          fill
          unoptimized
          className="object-cover"
          onError={() => setImageError(true)}
        />
      </div>
    );
  }

  // No stored cover: neutral placeholder instead of a colored gradient
  return (
    <div className="w-14 h-20 rounded-md bg-subtle shrink-0 shadow-2xs border border-black/10" />
  );
}
