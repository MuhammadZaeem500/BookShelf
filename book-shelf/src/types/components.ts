/**
 * Component Props Types
 */

import React from "react";
import { Book } from "./books";
import { ConnectionType, ProfileStats } from "./users";
import { AuthorItem } from "./friends";

// Profile & Stats Components
export interface ProfileHeaderProps {
  name?: string;
  handle?: string;
  avatarInitials?: string;
  avatarBg?: string;
  avatarUrl?: string | null;
  bio?: string;
  stats?: ProfileStats;
  onStatClick?: (type: ConnectionType) => void;
  onUpdateProfile?: (data: {
    name?: string;
    username?: string;
    bio?: string;
  }) => void;
}

export interface YourWeekProps {
  booksFinished?: number;
  pagesRead?: number;
  reviewsWritten?: number;
}

export interface ReadingGoalProps {
  year: number;
  booksRead: number;
  targetBooks: number;
}

// Book Components
export interface BooksCardProps {
  imageSrc: string;
  imageAlt: string;
  title: string;
  author: string;
}

export interface RecommendedBookProps {
  id?: string;
  title: string;
  author: string;
  rating: number;
  coverImage?: string | null;
  onAdd?: () => void;
}

export interface CurrentlyReadingProps {
  title: string;
  author: string;
  currentPage: number;
  totalPages: number;
  coverGradient: string;
}

export interface DynamicContinueReadingProps {
  bookId?: string;
  title: string;
  author: string;
  description?: string;
  currentPage?: number;
  totalPages?: number | null;
  coverImage?: string | null;
  coverGradient?: string;
  onDetails?: () => void;
  onProgressUpdated?: () => void;
}

export interface WantToReadProps {
  totalCount: number;
  books: any[];
  isLoading?: boolean;
  onSeeAll?: () => void;
  onBookClick?: (id: string) => void;
}

export interface EnhancedWantToReadProps extends WantToReadProps {
  isLoading?: boolean;
  onBookClick?: (id: string) => void;
  onRemoveBook?: (id: string) => Promise<void> | void;
  onAddClick?: () => void;
}

export interface BrowseByGenreCardProps {
  genres?: string[];
  onSelectGenre?: (genre: string) => void;
}

// Activity Components
export interface FriendActivityProps {
  initials: string;
  avatarBg: string;
  name: string;
  action:
    | "is reading"
    | "finished"
    | "wants to read"
    | "reviewed"
    | "added to library";
  bookTitle: string;
  rating?: number;
  timeAgo: string;
  coverImage?: string | null;
}

// Search & Filter Components
export interface AccordionItemProps {
  id: string;
  label: string;
  icon: React.ElementType;
  isActive: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}

export interface RecentSearchesCardProps {
  searches: string[];
  onSelectSearch?: (term: string) => void;
  onClearAll?: () => void;
}

export interface TrendingSearchesCardProps {
  trendingItems: string[];
  onSelectTrending?: (term: string) => void;
}

export interface PopularAuthorsCardProps {
  onSelectAuthor?: (author: AuthorItem) => void;
}

// Modal Components
export interface ProfileAvatarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSignOut: () => void;
  onAddAccount: () => void;
  userName?: string;
  userEmail?: string;
}

export interface AddBookModalProps {
  isOpen: boolean;
  onClose: () => void;
  onBookAdded: () => void;
}

export interface NotificationDropdownProps {
  isOpen: boolean;
  onClose: () => void;
  onUnreadCountChange?: (count: number) => void;
  // The bell button's wrapper; used to anchor the desktop panel and to ignore clicks on it
  triggerRef?: React.RefObject<HTMLElement | null>;
}

// Settings Modal Components
export interface ChangeEmailModalProps {
  isOpen: boolean;
  currentEmail: string;
  onClose: () => void;
  onSave: (newEmail: string) => void;
}

export interface EditGenresModalProps {
  isOpen: boolean;
  allGenres: string[];
  tempGenres: string[];
  onToggleGenre: (genre: string) => void;
  onClose: () => void;
  onSave: () => void;
}

export interface UpdatePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: () => void;
}

// Settings Components
export interface SelectDropdownProps {
  value: string;
  options: Array<string | { value: string; label: string }>;
  onChange: (value: string) => void;
}

export interface SettingsRowProps {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  isLast?: boolean;
}

export interface SettingsSectionProps {
  title: string;
  children: React.ReactNode;
  isDanger?: boolean;
}

export interface ToggleSwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
}
