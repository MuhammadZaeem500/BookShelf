import { apiClient } from "./apiClient";
import { useAuth } from "@/context/AuthContext";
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
  async getProfile(): Promise<UserProfile> {
    return apiClient.get<UserProfile>("/users/me");
  }

  async getUserStats(): Promise<UserStats> {
    return apiClient.get<UserStats>("/users/me/stats");
  }

  async getFollowers(): Promise<Follower[]> {
    return apiClient.get<Follower[]>("/users/me/followers");
  }

  async getFollowing(): Promise<Following[]> {
    return apiClient.get<Following[]>("/users/me/following");
  }

  async getWeeklyStats(): Promise<WeeklyStats> {
    return apiClient.get<WeeklyStats>("/users/me/stats/weekly");
  }

  async getSuggestedUsers(): Promise<UserProfile[]> {
    return apiClient.get<UserProfile[]>("/users/suggestions");
  }

  async updateProfile(data: UpdateProfileRequest): Promise<UserProfile> {
    return apiClient.patch<UserProfile>("/users/me", data);
  }

  async followUser(userId: string): Promise<{ success: boolean; message: string }> {
    return apiClient.post(`/users/${userId}/follow`, {});
  }

  async unfollowUser(userId: string): Promise<{ success: boolean; message: string }> {
    return apiClient.post(`/users/${userId}/unfollow`, {});
  }

  async getReadingGoal(year?: number): Promise<ReadingGoalStats> {
    const url = `/users/me/reading-goal${year ? `?year=${year}` : ""}`;
    return apiClient.get<ReadingGoalStats>(url);
  }

  async getFavoriteBooks(): Promise<Book[]> {
    return apiClient.get<Book[]>("/users/me/favorites");
  }

  async getUserDiary(): Promise<DiaryEntry[]> {
    return apiClient.get("/users/me/diary");
  }

  async getUserReviews(): Promise<Review[]> {
    return apiClient.get("/users/me/reviews");
  }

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

  async getCurrentlyReading(): Promise<Book[]> {
    return apiClient.get<Book[]>("/users/me/currently-reading");
  }

  async getNotifications(): Promise<Notification[]> {
    return apiClient.get<Notification[]>("/users/me/notifications");
  }

  async markNotificationsRead(): Promise<{ success: boolean; message: string }> {
    return apiClient.patch("/users/me/notifications/read", {});
  }

  async seedNotification(): Promise<Notification> {
    return apiClient.post<Notification>("/users/me/notifications/seed", {});
  }

  async updateReadingProgress(bookId: string, pagesRead: number): Promise<Book> {
    return apiClient.patch<Book>(`/users/me/books/${bookId}/progress`, {
      pagesRead,
    });
  }
}

export const usersService = new UsersService();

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
