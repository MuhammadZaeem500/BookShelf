/**
 * Friends & Social Types
 */

import { UserProfile } from "./users";

export interface Friend {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  username?: string;
  avatar?: string;
  createdAt?: string;
}

export interface FriendRequest {
  id: string;
  senderId: string;
  receiverId: string;
  status: "PENDING" | "ACCEPTED" | "REJECTED";
  createdAt?: string;
  sender?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    avatar?: string;
  };
}

export interface SearchUserResult {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  username?: string;
  avatar?: string;
  isFriend: boolean;
  hasRequest: boolean;
}

export interface AuthorItem {
  name: string;
  initials: string;
  bg: string;
  booksCount: number;
}
