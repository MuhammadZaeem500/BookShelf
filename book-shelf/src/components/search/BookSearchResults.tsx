"use client";

import { BookSuggestion } from "@/src/types";
import BookActions from "@/src/components/search/BookActions";

interface BookSearchResultsProps {
  query: string;
  minLength: number;
  results: BookSuggestion[];
  loading: boolean;
  searched: boolean;
  failed: boolean;
}

// The body of the search dropdown: status messages or one row per match.
export default function BookSearchResults({
  query,
  minLength,
  results,
  loading,
  searched,
  failed,
}: BookSearchResultsProps) {
  const message = (text: React.ReactNode, tone = "text-[#8C837A]") => (
    <p className={`px-4 py-5 text-xs text-center ${tone}`}>{text}</p>
  );

  if (query.length < minLength) {
    return message(`Keep typing — at least ${minLength} characters.`);
  }
  if (loading && results.length === 0) return message("Searching books...");
  if (failed) {
    return message(
      "Couldn't reach the server. Please try again.",
      "text-red-600",
    );
  }
  if (searched && results.length === 0) {
    return message(<>No books found for &ldquo;{query}&rdquo;.</>);
  }

  return (
    <ul className="divide-y divide-[#EFE8DF] dark:divide-[#2E2926]">
      {results.map((book) => (
        <li key={book.key} className="flex gap-3 p-3">
          <div className="w-11 h-16 rounded-md overflow-hidden shrink-0 bg-[#EFE8DF] border border-black/10 flex items-center justify-center">
            {book.coverImage ? (
              <img
                src={book.coverImage}
                alt={book.title}
                className="w-full h-full object-cover"
                loading="lazy"
              />
            ) : (
              <span className="text-[8px] font-semibold text-[#8C837A]">
                No cover
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="min-w-0">
              <p className="text-sm font-semibold text-[#1A1817] dark:text-[#F5F2EB] truncate">
                {book.title}
              </p>
              <p className="text-xs text-[#736B63] truncate">{book.author}</p>
            </div>
            <BookActions book={book} />
          </div>
        </li>
      ))}
    </ul>
  );
}
