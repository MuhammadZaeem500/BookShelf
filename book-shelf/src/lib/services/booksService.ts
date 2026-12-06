/**
 * Books Service
 * Handles all book-related API calls
 */

import { apiClient } from "./apiClient";
import { useAuth } from "@/context/AuthContext";
import {
  type Book,
  type AddBookRequest,
  type SearchFilters,
  type SearchResult,
  type BookshelfResponse,
  type TrendingSearch,
  ReadingStatus,
} from "@/types/books";

export interface ExternalBook {
  externalId: string;
  source: "google_books" | "open_library";
  title: string;
  subtitle: string | null;
  authors: string[];
  description: string;
  isbn13: string | null;
  isbn10: string | null;
  pageCount: number | null;
  publishedDate: string | null;
  publisher: string | null;
  categories: string[];
  averageRating: number | null;
  coverUrl: string | null;
}

class BooksService {
  /**
   * Add a book to user's shelf
   */
  async addBook(data: AddBookRequest): Promise<Book> {
    return apiClient.post<Book>("/books/add", data);
  }

  /**
   * Get available genres
   */
  async getGenres(): Promise<string[]> {
    return apiClient.get<string[]>("/books/genres");
  }

  /**
   * Get want-to-read books
   */
  async getWantToRead(limit?: number): Promise<Book[]> {
    const url = `/books/want-to-read${limit ? `?limit=${limit}` : ""}`;
    return apiClient.get<Book[]>(url);
  }

  /**
   * Get user's bookshelf
   */
  async getBookshelf(): Promise<BookshelfResponse> {
    return apiClient.get<BookshelfResponse>("/books");
  }

  /**
   * Remove a book from shelf
   */
  async removeBook(bookId: string): Promise<{ success: boolean; message: string }> {
    return apiClient.delete(`/books/${bookId}`);
  }

  /**
   * Get recently reading books
   */
  async getRecentReading(limit?: number): Promise<Book[]> {
    const url = `/books/recent${limit ? `?limit=${limit}` : ""}`;
    return apiClient.get<Book[]>(url);
  }

  /**
   * Search books with advanced filters
   */
  async searchBooks(filters: SearchFilters): Promise<{ books: SearchResult[]; total: number }> {
    const params = new URLSearchParams();

    if (filters.q) params.append("q", filters.q);
    if (filters.title) params.append("title", filters.title);
    if (filters.author) params.append("author", filters.author);
    if (filters.genre) params.append("genre", filters.genre);
    if (filters.releaseDate) params.append("releaseDate", filters.releaseDate);
    if (filters.language) params.append("language", filters.language);
    if (filters.isbn) params.append("isbn", filters.isbn);
    if (filters.page) params.append("page", filters.page.toString());
    if (filters.limit) params.append("limit", filters.limit.toString());

    const url = `/books/search?${params.toString()}`;
    return apiClient.get(url);
  }

  /**
   * Get trending searches
   */
  async getTrendingSearches(): Promise<TrendingSearch[]> {
    return apiClient.get<TrendingSearch[]>("/books/trending");
  }

  /**
   * Clear trending searches
   */
  async clearTrendingSearches(): Promise<{ success: boolean; message: string }> {
    return apiClient.delete("/books/trending/clear");
  }

  /**
   * Search external books (Penguin API)
   */
  async searchExternalBooks(
    query: string,
    options: { maxResults?: number; startIndex?: number } = {},
  ): Promise<{ items: ExternalBook[]; totalItems: number; source: ExternalBook["source"] }> {
    if (!query) return { items: [], totalItems: 0, source: "open_library" };
    const params = new URLSearchParams({ q: query });
    if (options.maxResults !== undefined) params.set("maxResults", String(options.maxResults));
    if (options.startIndex !== undefined) params.set("startIndex", String(options.startIndex));
    return apiClient.get(`/books/external/search?${params.toString()}`);
  }

  /**
   * Get recommended books
   */
  async getRecommendedBooks(): Promise<Book[]> {
    return apiClient.get<Book[]>("/books/recommended");
  }
}

export const booksService = new BooksService();

// Re-export types
export type {
  Book,
  AddBookRequest,
  SearchFilters,
  SearchResult,
  BookshelfResponse,
  TrendingSearch,
} from "@/types/books";
export { ReadingStatus } from "@/types/books";
