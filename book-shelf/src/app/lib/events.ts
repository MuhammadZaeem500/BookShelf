// Fired after a book is added/started/logged from anywhere (e.g. the search
// bar) so pages that show the user's library can refetch their data.
export const LIBRARY_UPDATED_EVENT = "bookshelf:library-updated";

export function notifyLibraryUpdated() {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(LIBRARY_UPDATED_EVENT));
  }
}
