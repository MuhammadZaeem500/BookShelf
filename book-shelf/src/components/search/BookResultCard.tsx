"use client";

import { useState } from "react";
import { BookSuggestion, LibraryBookResult } from "@/src/types";
import BookActions from "@/src/components/search/BookActions";

// One result in the search page's "Results" grid: the real cover, the book's
// details, and the same add-to-library actions as the search dropdown.
export default function BookResultCard({ book }: { book: LibraryBookResult }) {
  // Publisher cover URLs are built from the ISBN and may not have an image
  const [coverFailed, setCoverFailed] = useState(false);
  const showCover = Boolean(book.coverImage) && !coverFailed;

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
    <div className="flex gap-4 p-4 bg-[#FAF7F2] border border-[#EFE8DF] rounded-2xl shadow-sm">
      <div className="w-20 h-28 rounded-lg overflow-hidden shrink-0 bg-[#EFE8DF] border border-black/10 shadow-sm flex items-center justify-center">
        {showCover ? (
          <img
            src={book.coverImage as string}
            alt={`Cover of ${book.title}`}
            className="w-full h-full object-cover"
            loading="lazy"
            onError={() => setCoverFailed(true)}
          />
        ) : (
          <span className="text-[9px] font-semibold text-[#8C837A] text-center px-1">
            No cover
          </span>
        )}
      </div>

      <div className="min-w-0 flex-1 flex flex-col gap-2">
        <div className="min-w-0 space-y-0.5">
          <h4 className="font-bold text-sm text-[#1A1817] line-clamp-2">
            {book.title}
          </h4>
          <p className="text-xs text-[#736B63] line-clamp-1">
            By {book.author}
          </p>
        </div>

        {(book.genre || book.language) && (
          <div className="flex flex-wrap gap-2">
            {book.genre && (
              <span className="px-2 py-0.5 bg-[#EFE8DF] text-[#524B45] text-[10px] font-semibold rounded-md">
                {book.genre}
              </span>
            )}
            {book.language && (
              <span className="px-2 py-0.5 bg-[#EFE8DF] text-[#524B45] text-[10px] font-semibold rounded-md">
                {book.language}
              </span>
            )}
          </div>
        )}

        <div className="mt-auto pt-1">
          <BookActions book={suggestion} />
        </div>
      </div>
    </div>
  );
}
