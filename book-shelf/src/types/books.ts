/**
 * Books & Reading Types
 */

export enum ReadingStatus {
  WANT_TO_READ = "WANT_TO_READ",
  CURRENTLY_READING = "CURRENTLY_READING",
  READ = "READ",
}

export interface UserBook {
  id: string;
  userId: string;
  bookId: string;
  status: ReadingStatus;
  isFavorite: boolean;
  pagesRead?: number;
  percentage?: number;
  book: Book;
}

export interface Book {
  id: string;
  title: string;
  author: string;
  isbn?: string;
  coverImage?: string;
  genre?: string;
  status?: ReadingStatus;
  createdAt?: string;
  updatedAt?: string;
  pagesRead?: number;
  totalPages?: number;
  description?: string;
  coverUrl?: string;
  pageCount?: number;
  isFavorite?: boolean;
}

export interface BookItem {
  id: number;
  title: string;
  author: string;
  description: string;
  currentPage: number;
  totalPages: number;
  coverImage?: string;
}

export interface PopularBook {
  id: string;
  title: string;
  author: string;
  coverImage?: string;
  reviewCount: number;
  avgRating?: number;
  genre?: string;
  coverUrl?: string;
  rating?: number;
  logCount?: number;
}

// A book suggested by GET /books/recommended
export interface RecommendedBook {
  // True when this book matches the reader's authors or genres. False means
  // it is part of the starter / popular list.
  matchesTaste?: boolean;
  id: string;
  title: string;
  author: string;
  coverImage?: string | null;
  coverUrl?: string | null;
  genre?: string | null;
  isbn?: string | null;
  pageCount?: number | null;
  rating?: number;
}

export interface CurrentlyReading {
  id?: string;
  status?: string;
  currentPage?: number;
  totalPages?: number | null;
  book: {
    id?: string;
    title: string;
    author: string;
    coverUrl?: string;
    description?: string;
  };
}

export interface BookData {
  title: string;
  author: string;
  description: string;
  currentPage: number;
  totalPages: number;
  coverImage?: string;
  onContinue?: () => void;
  onDetails?: () => void;
}

export interface WantToReadBook {
  id: string;
  title: string;
  author: string;
  coverUrl?: string | null;
  coverImage?: string | null;
  isbn?: string;
  genre?: string;
  pageCount?: number;
  coverGradient: string;
}

export interface AddBookRequest {
  title: string;
  author: string;
  isbn?: string;
  coverImage?: string;
  genre?: string;
  status?: ReadingStatus;
}

export interface SearchFilters {
  q?: string;
  title?: string;
  author?: string;
  genre?: string;
  releaseDate?: string;
  language?: string;
  isbn?: string;
  page?: number;
  limit?: number;
}

export interface SearchResult {
  id: string;
  title: string;
  author: string;
  isbn?: string;
  coverImage?: string;
  genre?: string;
  releaseDate?: string;
  language?: string;
  pages?: number;
}

export interface BookshelfResponse {
  books: Book[];
  total: number;
}

export interface TrendingSearch {
  query: string;
  count: number;
}

export interface WantToReadResponse {
  totalCount: number;
  books: WantToReadBook[];
}

export interface ReadingGoalResponse {
  year: number;
  booksRead: number;
  targetBooks: number;
}

export interface BookGridItem {
  id: string;
  title: string;
  author: string;
  coverGradient?: string;
  coverUrl?: string | null;
  coverImage?: string | null;
  genre?: string | null;
}

export interface LoggedBook {
  id: string;
  status: string;
  rating?: number;
  updatedAt: string;
  createdAt: string;
  book: {
    id: string;
    title: string;
    author: string;
    pages?: number;
    coverUrl?: string;
  };
}

export interface RecentReadingItem {
  id: string;
  title: string;
  author: string;
  rating: number;
  dateLabel: string;
  coverGradient?: string;
  coverUrl?: string | null;
}
