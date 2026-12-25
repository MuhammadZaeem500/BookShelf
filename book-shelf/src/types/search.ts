export interface BookSuggestion {
  key: string;
  id?: string;
  title: string;
  author: string;
  coverImage?: string | null;
  isbn?: string;
  genre?: string;
  pageCount?: number;
  userStatus?: "WANT_TO_READ" | "READING" | "READ";
  source: "library" | "external";
}

export interface UserSearchResult {
  id: string;
  name: string;
  username?: string | null;
  booksRead: number | null;
  isFollowing: boolean;
  isRequested?: boolean;
  isPrivate?: boolean;
  followsYou: boolean;
}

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
  avgRating?: number | null;
  ratingCount?: number;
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
