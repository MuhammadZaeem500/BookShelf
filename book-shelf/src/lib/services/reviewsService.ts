/**
 * Reviews Service
 * Handles all review-related API calls
 */

import { apiClient } from "./apiClient";
import { type Review, type DiaryEntry, type LogBookRequest } from "@/types/reviews";
import { type PopularBook } from "@/types/books";

class ReviewsService {
  /**
   * Log a book as read (create review)
   */
  async logBook(data: LogBookRequest): Promise<Review> {
    return apiClient.post<Review>("/reviews/log", data);
  }

  /**
   * Update a review
   */
  async updateReview(reviewId: string, content: string): Promise<Review> {
    return apiClient.patch<Review>(`/reviews/${reviewId}`, { content });
  }

  /**
   * Get user's diary entries
   */
  async getUserDiary(): Promise<DiaryEntry[]> {
    return apiClient.get<DiaryEntry[]>("/reviews/diary");
  }

  /**
   * Get currently reading books with reviews
   */
  async getCurrentlyReading(): Promise<Review[]> {
    return apiClient.get<Review[]>("/reviews/currently-reading");
  }

  /**
   * Get popular books with reviews
   */
  async getPopularBooks(limit?: number): Promise<PopularBook[]> {
    const url = `/reviews/popular${limit ? `?limit=${limit}` : ""}`;
    return apiClient.get<PopularBook[]>(url);
  }
}

export const reviewsService = new ReviewsService();

// Re-export types
export type { Review, DiaryEntry, LogBookRequest } from "@/types/reviews";
