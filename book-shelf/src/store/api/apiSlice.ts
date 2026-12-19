import { createApi, fetchBaseQuery } from "@reduxjs/toolkit/query/react";
import type {
  ConnectionType,
  ConnectionUser,
  DiaryGroupItem,
  ReadingStatus,
  UserBook,
  UserStats,
} from "@/types";

// Where the access token is kept (same keys and order as lib/api.ts)
const TOKEN_KEYS = ["token", "access_token", "accessToken", "jwt"] as const;

function readToken(): string | null {
  if (typeof window === "undefined") return null;
  for (const key of TOKEN_KEYS) {
    const value = window.localStorage.getItem(key);
    if (value) return value;
  }
  return null;
}

export interface FollowRequest {
  id: string;
  createdAt: string;
  user: {
    id: string;
    name: string;
    username?: string | null;
    avatarUrl?: string | null;
  };
}

export interface FollowResponse {
  status?: "PENDING" | "ACCEPTED" | string;
}

// Every shelf and relationship list lives in one of these groups. A mutation
// names the groups it changes, and every mounted component reading that group
// refetches, so nothing needs a manual reload.
export const API_TAGS = [
  "Books",
  "Library",
  "Favorites",
  "Profile",
  "Connections",
  "Notifications",
] as const;

export const apiSlice = createApi({
  reducerPath: "api",
  baseQuery: fetchBaseQuery({
    baseUrl: process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000",
    timeout: 15000,
    prepareHeaders: (headers) => {
      const token = readToken();
      if (token) headers.set("Authorization", `Bearer ${token}`);
      return headers;
    },
  }),
  tagTypes: [...API_TAGS],
  // Unused results stay in the cache for 2 minutes, so going back to a page
  // shows it at once. A remount refetches only if the data is over 60 seconds
  // old. Mutations still invalidate the affected tags right away.
  keepUnusedDataFor: 120,
  refetchOnMountOrArgChange: 60,
  endpoints: (build) => ({
    // ----- Library and shelves -------------------------------------------
    getDiary: build.query<DiaryGroupItem[], void>({
      query: () => "/users/me/diary",
      transformResponse: (response: DiaryGroupItem[] | null) => response ?? [],
      providesTags: ["Library"],
    }),

    // Books the reader is part-way through. Lives on the shelf, so it refreshes
    // with the library.
    getReadingBooks: build.query<UserBook[], void>({
      query: () => "/books/user-books?status=READING",
      transformResponse: (response: UserBook[] | null) => response ?? [],
      providesTags: ["Library"],
    }),

    getFavoriteBooks: build.query<UserBook[], void>({
      query: () => "/books/user-books?favorite=true",
      transformResponse: (response: UserBook[] | null) => response ?? [],
      providesTags: ["Favorites"],
    }),

    getProfileStats: build.query<UserStats, void>({
      query: () => "/users/me/stats",
      providesTags: ["Profile"],
    }),

    addBook: build.mutation<
      unknown,
      { bookId: string; status: ReadingStatus | string }
    >({
      query: (body) => ({ url: "/books/add", method: "POST", body }),
      invalidatesTags: ["Library", "Profile"],
    }),

    removeBook: build.mutation<unknown, string>({
      query: (bookId) => ({ url: `/books/${bookId}`, method: "DELETE" }),
      invalidatesTags: ["Library", "Favorites", "Profile"],
    }),

    updateBookStatus: build.mutation<
      unknown,
      { bookId: string; status: ReadingStatus | string; pagesRead?: number }
    >({
      query: ({ bookId, ...body }) => ({
        url: `/users/me/books/${bookId}/status`,
        method: "PATCH",
        body,
      }),
      invalidatesTags: ["Library", "Profile"],
    }),

    // Pin or unpin a favorite. Unpinning updates the favorites list at once
    // and rolls back if the server rejects it.
    setFavorite: build.mutation<
      unknown,
      { bookId: string; isFavorite: boolean }
    >({
      query: ({ bookId, isFavorite }) => ({
        url: `/books/user-books/${bookId}/favorite`,
        method: "POST",
        body: { isFavorite },
      }),
      invalidatesTags: ["Favorites", "Library", "Profile"],
      async onQueryStarted({ bookId, isFavorite }, { dispatch, queryFulfilled }) {
        if (isFavorite) return; // Adding needs the full book row, so wait for the server
        const patch = dispatch(
          apiSlice.util.updateQueryData("getFavoriteBooks", undefined, (draft) => {
            const index = draft.findIndex(
              (row) => row.bookId === bookId || row.book?.id === bookId,
            );
            if (index >= 0) draft.splice(index, 1);
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),

    // ----- Connections and follow requests -------------------------------
    getConnections: build.query<ConnectionUser[], { type: ConnectionType }>({
      query: ({ type }) => `/users/me/connections?type=${type}`,
      transformResponse: (response: { items?: ConnectionUser[] } | null) =>
        response?.items ?? [],
      providesTags: ["Connections"],
    }),

    getFollowRequests: build.query<FollowRequest[], void>({
      query: () => "/users/me/follow-requests",
      transformResponse: (response: FollowRequest[] | null) => response ?? [],
      providesTags: ["Notifications"],
    }),

    followUser: build.mutation<FollowResponse, string>({
      query: (userId) => ({ url: `/users/${userId}/follow`, method: "POST" }),
      invalidatesTags: ["Connections", "Profile", "Notifications"],
    }),

    // Removes the user from the Following and Friends lists right away
    unfollowUser: build.mutation<unknown, string>({
      query: (userId) => ({ url: `/users/${userId}/unfollow`, method: "POST" }),
      invalidatesTags: ["Connections", "Profile", "Notifications"],
      async onQueryStarted(userId, { dispatch, queryFulfilled }) {
        const patches = (["following", "friends"] as const).map((type) =>
          dispatch(
            apiSlice.util.updateQueryData("getConnections", { type }, (draft) => {
              const index = draft.findIndex((row) => row.id === userId);
              if (index >= 0) draft.splice(index, 1);
            }),
          ),
        );
        try {
          await queryFulfilled;
        } catch {
          patches.forEach((patch) => patch.undo());
        }
      },
    }),

    respondToFollowRequest: build.mutation<
      unknown,
      { requestId: string; action: "accept" | "decline" }
    >({
      query: ({ requestId, action }) => ({
        url: `/users/me/follow-requests/${encodeURIComponent(requestId)}/${action}`,
        method: "POST",
      }),
      invalidatesTags: ["Connections", "Notifications", "Profile"],
    }),
  }),
});

export const {
  useGetDiaryQuery,
  useGetFavoriteBooksQuery,
  useGetReadingBooksQuery,
  useGetProfileStatsQuery,
  useAddBookMutation,
  useRemoveBookMutation,
  useUpdateBookStatusMutation,
  useSetFavoriteMutation,
  useGetConnectionsQuery,
  useGetFollowRequestsQuery,
  useFollowUserMutation,
  useUnfollowUserMutation,
  useRespondToFollowRequestMutation,
} = apiSlice;
