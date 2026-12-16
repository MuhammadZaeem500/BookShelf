"use client";

import { Star } from "lucide-react";
import { BookSuggestion, LibraryBookResult } from "@/types";
import BookActions from "@/components/search/BookActions";
import BookCover from "@/components/ui/BookCover";

// One result in the search page's "Results" grid: the real cover, the book's
// details, and the same add-to-library actions as the search dropdown.
export default function BookResultCard({
  book,
  priority = false,
}: {
  book: LibraryBookResult;
  // The first results on screen load their covers first
  priority?: boolean;
}) {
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
        isbn={book.isbn}
        priority={priority}
        className="w-20 sm:w-24"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <div className="min-w-0 space-y-0.5">
          <h4 className="line-clamp-2 font-serif text-base font-medium leading-snug text-ink">
            {book.title}
          </h4>
          <p className="line-clamp-1 text-sm text-ink-soft">{book.author}</p>
        </div>

        {book.avgRating ? (
          <p className="flex items-center gap-1.5 text-xs text-ink-soft">
            <Star className="h-3.5 w-3.5 fill-star text-star" aria-hidden="true" />
            <span className="font-semibold text-ink">{book.avgRating.toFixed(1)}</span>
            <span>
              ({book.ratingCount ?? 0} {(book.ratingCount ?? 0) === 1 ? "rating" : "ratings"})
            </span>
          </p>
        ) : (
          <p className="text-xs text-muted">No ratings yet</p>
        )}

        {book.description ? (
          <p className="line-clamp-3 text-sm leading-relaxed text-ink-soft">
            {book.description}
          </p>
        ) : null}

        {book.reviews && book.reviews.length > 0 ? (
          <ul className="space-y-1.5 border-l-2 border-line pl-3">
            {book.reviews.map((review) => (
              <li key={review.id} className="text-xs text-ink-soft">
                <span className="font-semibold text-ink">
                  {review.user?.name || review.user?.username || "Reader"}
                </span>
                {review.rating ? (
                  <span className="text-muted"> · {review.rating} / 5</span>
                ) : null}
                <p className="line-clamp-2">{review.content}</p>
              </li>
            ))}
          </ul>
        ) : null}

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
