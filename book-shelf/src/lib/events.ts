// Fired after a book is added/started/logged from anywhere (e.g. the search
// bar) so pages that show the user's library can refetch their data.
export const LIBRARY_UPDATED_EVENT = "bookshelf:library-updated";

export function notifyLibraryUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(LIBRARY_UPDATED_EVENT));
  }
}

// Fired after a favorite book is added or removed, so every list of favorites
// (the profile and the Favorite Books page) can refetch.
export const FAVORITES_UPDATED_EVENT = "bookshelf:favorites-updated";

export function notifyFavoritesUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(FAVORITES_UPDATED_EVENT));
  }
}

// Fired after the user follows / unfollows someone so the friends activity
// feed on the homepage refreshes.
export const FOLLOWING_UPDATED_EVENT = "bookshelf:following-updated";

export function notifyFollowingUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(FOLLOWING_UPDATED_EVENT));
  }
}
