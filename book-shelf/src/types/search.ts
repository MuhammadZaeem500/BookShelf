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

// A person returned by GET /users/search. The backend never sends emails.
export interface UserSearchResult {
  id: string;
  name: string;
  username?: string | null;
  // Null when a private account's reading is hidden from this viewer
  booksRead: number | null;
  isFollowing: boolean;
  // A follow request to this private profile is waiting for its owner
  isRequested?: boolean;
  // Private profiles need the owner to accept a follow request
  isPrivate?: boolean;
  followsYou: boolean;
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
  description?: string | null;
  // Average of every reader's rating (half stars allowed), null if unrated
  avgRating?: number | null;
  ratingCount?: number;
  // Up to two written reviews, newest first
  reviews?: BookReviewPreview[];
}

export interface BookReviewPreview {
  id: string;
  rating: number | null;
  content: string | null;
  updatedAt: string;
  user?: { name?: string | null; username?: string | null } | null;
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
