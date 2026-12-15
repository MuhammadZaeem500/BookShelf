/**
 * Central exports for all types
 * Import types from here for consistency across the app
 */

// API & Error Types
export { ApiError, type ApiResponse } from "./api";

// Authentication
export {
  type AuthResponse,
  type AuthContextType,
  type ChangePasswordRequest,
  type DeleteAccountRequest,
  type ForgotPasswordRequest,
  type LoginRequest,
  type RegisterRequest,
  type ResetPasswordRequest,
  type ResendOtpRequest,
  type User,
  type VerifyEmailRequest,
} from "./auth";

// Books & Reading
export {
  type AddBookRequest,
  type Book,
  type BookData,
  type BookGridItem,
  type BookItem,
  type BookshelfResponse,
  type CurrentlyReading,
  type LoggedBook,
  type PopularBook,
  type UserBook,
  type ReadingGoalResponse,
  type ReadingStatus,
  type RecentReadingItem,
  type RecommendedBook,
  type SearchFilters,
  type SearchResult,
  type TrendingSearch,
  type WantToReadBook,
  type WantToReadResponse,
  ReadingStatus as ReadingStatusEnum,
} from "./books";

// Users & Profiles
export {
  type ConnectionUser,
  type ConnectionType,
  type Follower,
  type Following,
  type Notification,
  type NotificationItem,
  type ProfileStats,
  type ReadingGoalStats,
  type ReadingStats,
  type UpdateProfileRequest,
  type UserProfile,
  type UserProfileData,
  type UserProfileStats,
  type UserStats,
  type WeeklyStats,
} from "./users";

// Reviews & Diary
export {
  type DateGroup,
  type DiaryEntry,
  type DiaryGroupItem,
  type LogBookRequest,
  type Review,
  type ReviewItem,
} from "./reviews";

// Friends & Social
export {
  type AuthorItem,
  type Friend,
  type FriendRequest,
  type SearchUserResult,
} from "./friends";

// Activities
export {
  type Activity,
  type ActivityApiResponse,
  type ActivityItem,
  type ActivityUser,
  type FriendActivityItem,
  type TimelineResponse,
} from "./activities";

// Search
export {
  type BookSuggestion,
  type LibraryBookResult,
  type SearchBookResult,
  type UserSearchResult,
} from "./search";

// Component Props
export {
  type AccordionItemProps,
  type AddBookModalProps,
  type BooksCardProps,
  type BrowseByGenreCardProps,
  type ChangeEmailModalProps,
  type CurrentlyReadingProps,
  type DynamicContinueReadingProps,
  type EditGenresModalProps,
  type EnhancedWantToReadProps,
  type FriendActivityProps,
  type NotificationDropdownProps,
  type PopularAuthorsCardProps,
  type ProfileAvatarModalProps,
  type ProfileHeaderProps,
  type ReadingGoalProps,
  type RecentSearchesCardProps,
  type RecommendedBookProps,
  type SelectDropdownProps,
  type SettingsRowProps,
  type SettingsSectionProps,
  type ToggleSwitchProps,
  type TrendingSearchesCardProps,
  type UpdatePasswordModalProps,
  type WantToReadProps,
  type YourWeekProps,
} from "./components";
