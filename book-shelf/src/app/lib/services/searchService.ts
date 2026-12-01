/**
 * Search Service
 * Handles all search-related API calls
 */

import { apiClient } from "./apiClient";
import { type SearchBookResult } from "@/types/search";

class SearchService {
  /**
   * Search books
   */
  async searchBooks(query: string): Promise<SearchBookResult[]> {
    if (!query) return [];
    return apiClient.get<SearchBookResult[]>(
      `/search/books?q=${encodeURIComponent(query)}`
    );
  }
}

export const searchService = new SearchService();

// Re-export types
export type { SearchBookResult } from "@/types/search";
