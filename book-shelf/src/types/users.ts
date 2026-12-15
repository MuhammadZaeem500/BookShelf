/**
 * User & Profile Types
 */

export interface UserProfile {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  username?: string;
  bio?: string;
  avatar?: string;
  avatarUrl?: string | null;
  createdAt?: string;
  updatedAt?: string;
  followerCount?: number;
  followingCount?: number;
  isFollowing?: boolean;
  name?: string;
  stats?: ProfileStats;
}

export interface UserProfileData {
  id: string;
  name?: string;
  username?: string;
  bio?: string;
  location?: string;
  email?: string;
  avatarUrl?: string | null;
}

export interface UserStats {
  booksRead: number;
  booksWantToRead: number;
  currentlyReading: number;
  totalReviews: number;
  totalPages?: number;
  avgRating?: number;
  reading?: number;
  wantToRead?: number;
  reviews?: number;
  friends?: number;
  followers?: number;
  following?: number;
}

export interface ProfileStats {
  booksRead: number;
  reading: number;
  wantToRead: number;
  reviews: number;
  friends: number;
  followers: number;
  following: number;
}

export interface WeeklyStats {
  pagesRead: number;
  booksCompleted: number;
  daysActive: number;
  currentStreak: number;
}

export interface ReadingGoalStats {
  year: number;
  goal: number;
  completed: number;
  percentage: number;
  booksCompleted?: any[];
}

export interface Follower {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  username?: string;
  avatar?: string;
}

export interface Following {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  username?: string;
  avatar?: string;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  actorName: string;
  action: string;
  target: string;
  unread: boolean;
  createdAt?: string;
}

export interface UpdateProfileRequest {
  firstName?: string;
  lastName?: string;
  username?: string;
  bio?: string;
  avatar?: string;
}

// One row in the Friends / Followers / Following lists. Never carries an email.
export type ConnectionType = "friends" | "followers" | "following";

export interface ConnectionUser {
  id: string;
  name: string;
  username?: string | null;
  avatarUrl?: string | null;
  // Null when a private account's bio is hidden from this viewer
  bio?: string | null;
  isPrivate: boolean;
  isFollowing: boolean;
  followsYou: boolean;
}

export interface UserProfileStats {
  annualGoal?: number;
  booksReadThisYear?: number;
  booksRead?: number;
}

export interface ReadingStats {
  booksReadThisYear?: number;
  pagesReadLifetime?: number;
  readingStreakDays?: number;
  annualGoal?: number;
}

export interface NotificationItem {
  id: string;
  type: "like" | "follow" | "read" | "reading" | "review" | "friend" | "security";
  user: string;
  action: string;
  target?: string;
  time: string;
  createdAt?: string;
  unread: boolean;
}
