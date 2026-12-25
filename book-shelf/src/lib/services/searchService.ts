import { apiClient } from "./apiClient";
import { type SearchBookResult } from "@/types/search";

class SearchService {
  async searchBooks(query: string): Promise<SearchBookResult[]> {
    if (!query) return [];
    return apiClient.get<SearchBookResult[]>(
      `/search/books?q=${encodeURIComponent(query)}`
    );
  }
}

export const searchService = new SearchService();

export type { SearchBookResult } from "@/types/search";
