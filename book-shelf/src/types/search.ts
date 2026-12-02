/**
 * Search Types
 */

// A book shown in the search dropdown. "library" books already exist in the
// app's database (they have an id); "external" ones come from Penguin Random
// House and are created in the database when the user adds them.
export interface BookSuggestion {
  key: string;
  id?: string;
  title: string;
  author: string;
  coverImage?: string | null;
  isbn?: string;
  genre?: string;
  pageCount?: number;
  // The current user's shelf status for this book, if they already have it
  userStatus?: "WANT_TO_READ" | "READING" | "READ";
  source: "library" | "external";
}

// A book returned by GET /books/search (the app's own database), with the
// current user's shelf status when they already have it.
export interface LibraryBookResult {
  id: string;
  title: string;
  author: string;
  coverImage?: string | null;
  genre?: string | null;
  language?: string | null;
  isbn?: string | null;
  pageCount?: number | null;
  userStatus?: BookSuggestion["userStatus"];
}

export interface SearchBookResult {
  id: string;
  title: string;
  author: string;
  coverImage?: string;
  genre?: string;
  isbn?: string;
  releaseDate?: string;
}
