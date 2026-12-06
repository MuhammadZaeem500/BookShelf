"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Heart, Loader2, Plus, Trash2 } from "lucide-react";
import FavoriteShareCardModal from "@/components/favorites/FavoriteShareCardModal";
import { fetchApi } from "@/lib/api";
import {
  FAVORITES_UPDATED_EVENT,
  notifyFavoritesUpdated,
} from "@/lib/events";
import { BookGridItem, UserBook } from "@/types";
import FavoritePicker from "@/components/favorites/FavoritePicker";
import BookCover from "@/components/ui/BookCover";
import { useToast } from "@/components/ui/Toast";

// Every book the reader pinned as a favorite, with add and remove.
export default function FavoriteBooksPage() {
  const toast = useToast();
  const [books, setBooks] = useState<BookGridItem[]>([]);
  const [loading, setLoading] = useState(true);
  // The reason the list could not load (null when it loaded fine)
  const [loadError, setLoadError] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [sharingBook, setSharingBook] = useState<BookGridItem | null>(null);

  const load = useCallback(async () => {
    try {
      const data = await fetchApi<UserBook[]>("/books/user-books?favorite=true");
      const rows = Array.isArray(data) ? data : [];
      setBooks(rows.map(({ book, status, isFavorite }) => ({
        ...book,
        coverUrl: book.coverUrl ?? book.coverImage ?? null,
        status,
        isFavorite,
      } as BookGridItem)));
      setLoadError(null);
    } catch (err: unknown) {
      console.error("Failed to load favorites:", err);
      const status = err && typeof err === "object" && "status" in err
        ? (err as { status: number }).status
        : undefined;
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "";
      if (err instanceof TypeError) {
        // fetch itself failed: the backend is off or the URL is wrong
        setLoadError(
          "Can't reach the server. Check that the backend is running.",
        );
      } else if (status === 404) {
        setLoadError(
          "The server doesn't have this feature yet. Restart the backend so it picks up the latest code.",
        );
      } else if (status === 401 || status === 403) {
        setLoadError("Your session has expired. Please sign in again.");
      } else if (status && status >= 500) {
        setLoadError(
          "The server hit an error. The database probably needs the Favorites update: stop the backend, run \"npm run db:update\" in the backend folder, then start it again.",
        );
      } else {
        setLoadError(message || "Something went wrong.");
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load();
    // Changed from the picker, or from another tab of the app
    const refresh = () => load();
    window.addEventListener(FAVORITES_UPDATED_EVENT, refresh);
    const openSpotlight = () => setBooks((current) => {
      if (current[0]) setSharingBook(current[0]);
      return current;
    });
    window.addEventListener("bookshelf:open-favorite-share-card", openSpotlight);
    return () => {
      window.removeEventListener(FAVORITES_UPDATED_EVENT, refresh);
      window.removeEventListener("bookshelf:open-favorite-share-card", openSpotlight);
    };
  }, [load]);

  const remove = async (book: BookGridItem) => {
    if (removingId) return;
    try {
      setRemovingId(book.id);
      await fetchApi(`/books/user-books/${book.id}/favorite`, { method: "POST", body: JSON.stringify({ isFavorite: false }) });
      setBooks((prev) => prev.filter((b) => b.id !== book.id));
      notifyFavoritesUpdated();
      toast.info("Removed from favorites", { description: book.title });
    } catch (err: unknown) {
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "Please try again.";
      toast.error("Couldn't remove the book", {
        description: message,
      });
    } finally {
      setRemovingId(null);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0 space-y-6 p-4 sm:p-6">
      <div className="space-y-3">
        <Link
          href="/profile"
          className="inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-ink-soft hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to profile
        </Link>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1">
            <h1 className="flex items-center gap-2.5 font-serif text-2xl font-semibold tracking-tight text-ink md:text-3xl">
              <Heart className="h-6 w-6 text-accent" />
              Favorite Books
            </h1>
            <p className="text-sm text-ink-soft">
              {loading
                ? "Loading your favorites..."
                : `${books.length} ${books.length === 1 ? "book" : "books"} pinned to your profile`}
            </p>
          </div>
          {/* The picker copies the current favorites when it opens, so wait
              until they have loaded */}
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            disabled={loading || loadError !== null}
            className="btn btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add books
          </button>
        </div>
      </div>

      {loading ? (
        <div
          className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4"
          aria-busy="true"
          aria-label="Loading favorites"
        >
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="space-y-2">
              <div className="skeleton aspect-[2/3] w-full" />
              <div className="skeleton h-4 w-3/4" />
              <div className="skeleton h-3 w-1/2" />
            </div>
          ))}
        </div>
      ) : loadError !== null ? (
        <div
          role="alert"
          className="space-y-3 rounded-2xl border border-line bg-surface p-10 text-center"
        >
          <p className="text-sm font-semibold text-danger">
            Couldn&apos;t load your favorites.
          </p>
          <p className="mx-auto max-w-md text-sm text-ink-soft">{loadError}</p>
          <button
            type="button"
            onClick={() => load()}
            className="btn btn-secondary btn-sm"
          >
            Try again
          </button>
        </div>
      ) : books.length === 0 ? (
        <div className="space-y-3 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <Heart className="mx-auto h-8 w-8 text-muted" />
          <h2 className="font-serif text-lg font-medium text-ink">
            No favorites yet
          </h2>
          <p className="mx-auto max-w-sm text-sm text-ink-soft">
            Pin the books you love most. They show up on your profile.
          </p>
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            className="btn btn-primary"
          >
            <Plus className="h-4 w-4" />
            Add your first favorite
          </button>
        </div>
      ) : (
        <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 md:grid-cols-4">
          {books.map((book) => (
            <li key={book.id} className="min-w-0 space-y-2">
              <BookCover
                title={book.title}
                author={book.author}
                src={book.coverUrl}
              />
              <div className="min-w-0">
                <p className="line-clamp-2 font-serif text-base font-medium leading-snug text-ink">
                  {book.title}
                </p>
                <p className="line-clamp-1 text-sm text-ink-soft">
                  {book.author}
                </p>
                {book.genre && (
                  <span className="pill pill-neutral mt-1.5 max-w-full truncate">
                    {book.genre}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2"><button type="button" onClick={() => setSharingBook(book)} className="btn btn-secondary btn-sm">Share Card</button><button
                type="button"
                onClick={() => remove(book)}
                disabled={removingId !== null}
                aria-label={`Remove ${book.title} from favorites`}
                className="btn btn-danger-ghost btn-sm -ml-2"
              >
                {removingId === book.id ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Trash2 className="h-3.5 w-3.5" />
                )}
                Remove
              </button></div>
            </li>
          ))}
        </ul>
      )}

      {pickerOpen && (
        <FavoritePicker
          favoriteIds={books.map((b) => b.id)}
          onClose={() => setPickerOpen(false)}
          onChanged={load}
        />
      )}
      {sharingBook && <FavoriteShareCardModal book={sharingBook} onClose={() => setSharingBook(null)} />}
    </div>
  );
}
