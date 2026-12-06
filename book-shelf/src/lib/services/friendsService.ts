/**
 * Friends Service
 * Handles all friend-related API calls
 */

import { apiClient } from "./apiClient";
import { type UserProfile } from "@/types/users";
import {
  type Friend,
  type FriendRequest,
  type SearchUserResult,
} from "@/types/friends";

class FriendsService {
  /**
   * Search for users to add as friends
   */
  async searchUsers(query: string): Promise<SearchUserResult[]> {
    return apiClient.get<SearchUserResult[]>(
      `/friends/search-users?q=${encodeURIComponent(query)}`
    );
  }

  /**
   * Send friend request
   */
  async sendRequest(receiverId: string): Promise<FriendRequest> {
    return apiClient.post<FriendRequest>(`/friends/request/${receiverId}`, {});
  }

  /**
   * Respond to friend request
   */
  async respondToRequest(
    requestId: string,
    accept: boolean
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.post(`/friends/respond/${requestId}`, { accept });
  }

  /**
   * Get user's friends
   */
  async getFriends(): Promise<Friend[]> {
    return apiClient.get<Friend[]>("/friends");
  }

  /**
   * Get pending friend requests
   */
  async getPendingRequests(): Promise<FriendRequest[]> {
    return apiClient.get<FriendRequest[]>("/friends/requests/pending");
  }

  /**
   * Get user profile by ID
   */
  async getUserProfile(userId: string): Promise<UserProfile> {
    return apiClient.get<UserProfile>(`/friends/profile/${userId}`);
  }
}

export const friendsService = new FriendsService();

// Re-export types
export type { Friend, FriendRequest, SearchUserResult } from "@/types/friends";
