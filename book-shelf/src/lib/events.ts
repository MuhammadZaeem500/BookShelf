export const LIBRARY_UPDATED_EVENT = "bookshelf:library-updated";

export function notifyLibraryUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(LIBRARY_UPDATED_EVENT));
  }
}

export const FAVORITES_UPDATED_EVENT = "bookshelf:favorites-updated";

export function notifyFavoritesUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(FAVORITES_UPDATED_EVENT));
  }
}

export const FOLLOWING_UPDATED_EVENT = "bookshelf:following-updated";

export function notifyFollowingUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(FOLLOWING_UPDATED_EVENT));
  }
}
