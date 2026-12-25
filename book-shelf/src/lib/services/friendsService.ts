import { apiClient } from "./apiClient";
import { type UserProfile } from "@/types/users";
import {
  type Friend,
  type FriendRequest,
  type SearchUserResult,
} from "@/types/friends";

class FriendsService {
  async searchUsers(query: string): Promise<SearchUserResult[]> {
    return apiClient.get<SearchUserResult[]>(
      `/friends/search-users?q=${encodeURIComponent(query)}`
    );
  }

  async sendRequest(receiverId: string): Promise<FriendRequest> {
    return apiClient.post<FriendRequest>(`/friends/request/${receiverId}`, {});
  }

  async respondToRequest(
    requestId: string,
    accept: boolean
  ): Promise<{ success: boolean; message: string }> {
    return apiClient.post(`/friends/respond/${requestId}`, { accept });
  }

  async getFriends(): Promise<Friend[]> {
    return apiClient.get<Friend[]>("/friends");
  }

  async getPendingRequests(): Promise<FriendRequest[]> {
    return apiClient.get<FriendRequest[]>("/friends/requests/pending");
  }

  async getUserProfile(userId: string): Promise<UserProfile> {
    return apiClient.get<UserProfile>(`/friends/profile/${userId}`);
  }
}

export const friendsService = new FriendsService();

export type { Friend, FriendRequest, SearchUserResult } from "@/types/friends";
