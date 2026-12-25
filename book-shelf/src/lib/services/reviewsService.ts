import { apiClient } from "./apiClient";
import { type Review, type DiaryEntry, type LogBookRequest } from "@/types/reviews";
import { type PopularBook } from "@/types/books";

class ReviewsService {
  async logBook(data: LogBookRequest): Promise<Review> {
    return apiClient.post<Review>("/reviews/log", data);
  }

  async updateReview(reviewId: string, content: string): Promise<Review> {
    return apiClient.patch<Review>(`/reviews/${reviewId}`, { content });
  }

  async getUserDiary(): Promise<DiaryEntry[]> {
    return apiClient.get<DiaryEntry[]>("/reviews/diary");
  }

  async getCurrentlyReading(): Promise<Review[]> {
    return apiClient.get<Review[]>("/reviews/currently-reading");
  }

  async getPopularBooks(limit?: number): Promise<PopularBook[]> {
    const url = `/reviews/popular${limit ? `?limit=${limit}` : ""}`;
    return apiClient.get<PopularBook[]>(url);
  }
}

export const reviewsService = new ReviewsService();

export type { Review, DiaryEntry, LogBookRequest } from "@/types/reviews";
