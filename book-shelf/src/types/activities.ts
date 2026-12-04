/**
 * Activity Feed Types
 */

export interface Activity {
  id: string;
  userId: string;
  type: string;
  content: string;
  createdAt: string;
  user?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    avatar?: string;
  };
  metadata?: Record<string, unknown>;
}

export interface TimelineResponse {
  activities: Activity[];
  total: number;
  page: number;
  limit: number;
}

export interface ActivityUser {
  id: string;
  name?: string;
  email: string;
}

export interface ActivityItem {
  id: string;
  userId: string;
  type: string;
  metadata?: {
    title?: string;
    author?: string;
    rating?: number;
    review?: string;
    content?: string;
    friendId?: string;
    coverImage?: string;
    // "started reading" | "finished reading" | "added to want to read" |
    // "reviewed" | "added as read"
    actionText?: string;
    // ISO date a book was read ("added as read" entries)
    readOn?: string;
    // The other person on follow entries (FOLLOW_SENT / FOLLOW_RECEIVED)
    personId?: string;
    personName?: string;
    personUsername?: string;
  };
  createdAt: string;
  user: ActivityUser;
}

export interface ActivityApiResponse {
  data: ActivityItem[];
  pagination?: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface FriendActivityItem {
  id: string;
  user: {
    name: string;
    initials: string;
    avatarBg: string;
  };
  actionText: string;
  title: string;
  author: string;
  rating?: number;
  review?: string;
  timeAgo: string;
  coverGradient: string;
}
