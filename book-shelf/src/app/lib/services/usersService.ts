/**
 * Users Service
 * Handles all user-related API calls
 */

import { apiClient } from "./apiClient";
import { useAuth } from "@/src/app/context/AuthContext";
import { type Book, ReadingStatus } from "@/types/books";
import {
  type UserProfile,
  type UserStats,
  type WeeklyStats,
  type ReadingGoalStats,
  type Follower,
  type Following,
  type Notification,
  type UpdateProfileRequest,
} from "@/types/users";
import type { DiaryEntry, Review } from "@/types/reviews";

class UsersService {
  /**
   * Get current user profile
   */
  async getProfile(): Promise<UserProfile> {
    return apiClient.get<UserProfile>("/users/me");
  }

  /**
   * Get user stats
   */
  async getUserStats(): Promise<UserStats> {
    return apiClient.get<UserStats>("/users/me/stats");
  }

  /**
   * Get user followers
   */
  async getFollowers(): Promise<Follower[]> {
    return apiClient.get<Follower[]>("/users/me/followers");
  }

  /**
   * Get users that current user is following
   */
  async getFollowing(): Promise<Following[]> {
    return apiClient.get<Following[]>("/users/me/following");
  }

  /**
   * Get weekly stats
   */
  async getWeeklyStats(): Promise<WeeklyStats> {
    return apiClient.get<WeeklyStats>("/users/me/stats/weekly");
  }

  /**
   * Get suggested users to follow
   */
  async getSuggestedUsers(): Promise<UserProfile[]> {
    return apiClient.get<UserProfile[]>("/users/suggestions");
  }

  /**
   * Update user profile
   */
  async updateProfile(data: UpdateProfileRequest): Promise<UserProfile> {
    return apiClient.patch<UserProfile>("/users/me", data);
  }

  /**
   * Follow a user
   */
  async followUser(userId: string): Promise<{ success: boolean; message: string }> {
    return apiClient.post(`/users/${userId}/follow`, {});
  }

  /**
   * Unfollow a user
   */
  async unfollowUser(userId: string): Promise<{ success: boolean; message: string }> {
    return apiClient.post(`/users/${userId}/unfollow`, {});
  }

  /**
   * Get reading goal stats
   */
  async getReadingGoal(year?: number): Promise<ReadingGoalStats> {
    const url = `/users/me/reading-goal${year ? `?year=${year}` : ""}`;
    return apiClient.get<ReadingGoalStats>(url);
  }

  /**
   * Get favorite books
   */
  async getFavoriteBooks(): Promise<Book[]> {
    return apiClient.get<Book[]>("/users/me/favorites");
  }

  /**
   * Get user diary (reviews)
   */
  async getUserDiary(): Promise<DiaryEntry[]> {
    return apiClient.get("/users/me/diary");
  }

  /**
   * Get user reviews
   */
  async getUserReviews(): Promise<Review[]> {
    return apiClient.get("/users/me/reviews");
  }

  /**
   * Update reading status for a book
   */
  async updateReadingStatus(
    bookId: string,
    status: ReadingStatus,
    pagesRead?: number
  ): Promise<Book> {
    const body: { status: ReadingStatus; pagesRead?: number } = { status };
    if (pagesRead !== undefined) {
      body.pagesRead = pagesRead;
    }
    return apiClient.patch<Book>(`/users/me/books/${bookId}/status`, body);
  }

  /**
   * Get currently reading books
   */
  async getCurrentlyReading(): Promise<Book[]> {
    return apiClient.get<Book[]>("/users/me/currently-reading");
  }

  /**
   * Get user notifications
   */
  async getNotifications(): Promise<Notification[]> {
    return apiClient.get<Notification[]>("/users/me/notifications");
  }

  /**
   * Mark notifications as read
   */
  async markNotificationsRead(): Promise<{ success: boolean; message: string }> {
    return apiClient.patch("/users/me/notifications/read", {});
  }

  /**
   * Seed notification (for testing)
   */
  async seedNotification(): Promise<Notification> {
    return apiClient.post<Notification>("/users/me/notifications/seed", {});
  }

  /**
   * Update reading progress
   */
  async updateReadingProgress(bookId: string, pagesRead: number): Promise<Book> {
    return apiClient.patch<Book>(`/users/me/books/${bookId}/progress`, {
      pagesRead,
    });
  }
}

export const usersService = new UsersService();

// Re-export types
export type {
  UserProfile,
  UserStats,
  WeeklyStats,
  ReadingGoalStats,
  Follower,
  Following,
  Notification,
  UpdateProfileRequest,
} from "@/types/users";
