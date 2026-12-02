"use client";

import { useState } from "react";
import { BookSuggestion, UserSearchResult } from "@/src/types";
import { TypeAheadState } from "@/src/app/lib/useTypeAhead";
import BookActions from "@/src/components/search/BookActions";
import UserSearchRow from "@/src/components/search/UserSearchRow";
import BookCover from "@/src/components/ui/BookCover";

type Tab = "books" | "people";

interface BookSearchResultsProps {
  query: string;
  minLength: number;
  books: TypeAheadState<BookSuggestion>;
  people: TypeAheadState<UserSearchResult>;
}

// The body of the search dropdown: a Books / People switch, then status
// messages or one row per match.
export default function BookSearchResults({
  query,
  minLength,
  books,
  people,
}: BookSearchResultsProps) {
  const [chosen, setChosen] = useState<Tab | null>(null);

  const message = (text: React.ReactNode, tone = "text-muted") => (
    <p className={`px-4 py-6 text-sm text-center ${tone}`}>{text}</p>
  );

  // Same row height as a real result, so nothing jumps when data arrives
  const skeleton = (
    <ul aria-busy="true" aria-label="Loading results">
      {[0, 1, 2].map((i) => (
        <li key={i} className="flex gap-3 p-3">
          <div className="skeleton aspect-[2/3] w-11 shrink-0" />
          <div className="min-w-0 flex-1 space-y-2 pt-1">
            <div className="skeleton h-4 w-3/4" />
            <div className="skeleton h-3 w-1/2" />
            <div className="skeleton h-8 w-32" />
          </div>
        </li>
      ))}
    </ul>
  );

  if (query.length < minLength) {
    return message(`Keep typing — at least ${minLength} characters.`);
  }

  // Until the reader picks a tab, show whichever side has matches (books first)
  const tab: Tab =
    chosen ??
    (books.results.length === 0 && people.results.length > 0
      ? "people"
      : "books");
  const active = tab === "books" ? books : people;
  const noun = tab === "books" ? "books" : "people";

  const tabButton = (id: Tab, label: string, count: number) => (
    <button
      key={id}
      type="button"
      role="tab"
      aria-selected={tab === id}
      onClick={() => setChosen(id)}
      className={`min-h-11 flex-1 cursor-pointer border-b-2 py-2.5 text-sm font-semibold transition-colors ${
        tab === id
          ? "border-accent text-accent"
          : "border-transparent text-ink-soft hover:text-ink"
      }`}
    >
      {label}
      {count > 0 && <span className="ml-1 opacity-70">({count})</span>}
    </button>
  );

  let body: React.ReactNode;
  if (active.loading && active.results.length === 0) {
    body = skeleton;
  } else if (active.failed) {
    body = message(
      "Couldn't reach the server. Please try again.",
      "text-danger",
    );
  } else if (active.searched && active.results.length === 0) {
    body = message(<>No {noun} found for &ldquo;{query}&rdquo;.</>);
  } else if (tab === "people") {
    body = (
      <ul className="divide-y divide-line">
        {people.results.map((user) => (
          <li key={user.id}>
            <UserSearchRow user={user} />
          </li>
        ))}
      </ul>
    );
  } else {
    body = (
      <ul className="divide-y divide-line">
        {books.results.map((book) => (
          <li key={book.key} className="flex gap-3 p-3">
            <BookCover
              title={book.title}
              author={book.author}
              src={book.coverImage}
              compact
              className="w-11"
            />
            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="min-w-0">
                <p className="truncate font-serif text-base font-medium text-ink">
                  {book.title}
                </p>
                <p className="truncate text-sm text-ink-soft">{book.author}</p>
              </div>
              <BookActions book={book} />
            </div>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <div>
      <div
        role="tablist"
        className="sticky top-0 z-10 flex border-b border-line bg-surface"
      >
        {tabButton("books", "Books", books.results.length)}
        {tabButton("people", "People", people.results.length)}
      </div>
      {body}
    </div>
  );
}
