"use client";

import { BookSuggestion, LibraryBookResult } from "@/src/types";
import BookActions from "@/src/components/search/BookActions";
import BookCover from "@/src/components/ui/BookCover";

// One result in the search page's "Results" grid: the real cover, the book's
// details, and the same add-to-library actions as the search dropdown.
export default function BookResultCard({ book }: { book: LibraryBookResult }) {
  // Try the stored cover first, then Open Library by ISBN (?default=false makes
  // it answer 404 instead of a blank image, so a missing cover is detectable).
  const isbn = (book.isbn ?? "").replace(/[^0-9Xx]/g, "");
  const openLibrary = isbn
    ? `https://covers.openlibrary.org/b/isbn/${isbn}-M.jpg?default=false`
    : null;

  const suggestion: BookSuggestion = {
    key: `local-${book.id}`,
    id: book.id,
    title: book.title,
    author: book.author,
    coverImage: book.coverImage,
    isbn: book.isbn ?? undefined,
    genre: book.genre ?? undefined,
    pageCount: book.pageCount ?? undefined,
    userStatus: book.userStatus,
    source: "library",
  };

  return (
    <div className="liquid-glass flex min-w-0 gap-4 rounded-xl border border-line bg-surface p-4 shadow-[0_4px_14px_rgba(43,33,24,0.08)] transition-transform duration-200 hover:-translate-y-0.5">
      <BookCover
        title={book.title}
        author={book.author}
        src={book.coverImage}
        fallbackSrcs={[openLibrary]}
        className="w-20 sm:w-24"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="min-w-0 space-y-0.5">
          <h4 className="line-clamp-2 font-serif text-base font-medium leading-snug text-ink">
            {book.title}
          </h4>
          <p className="line-clamp-1 text-sm text-ink-soft">{book.author}</p>
        </div>

        {(book.genre || book.language || book.pageCount) && (
          <div className="flex flex-wrap items-center gap-2">
            {book.genre && (
              <span className="pill pill-neutral min-w-0 max-w-full whitespace-normal break-words">
                {book.genre}
              </span>
            )}
            {book.language && (
              <span className="pill pill-neutral">{book.language}</span>
            )}
            {book.pageCount ? (
              <span className="meta">{book.pageCount} pages</span>
            ) : null}
          </div>
        )}

        <div className="mt-auto pt-1">
          <BookActions book={suggestion} />
        </div>
      </div>
    </div>
  );
}
