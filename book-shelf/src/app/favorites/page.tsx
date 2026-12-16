"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Heart, Loader2, Plus, Trash2 } from "lucide-react";
import FavoriteShareCardModal from "@/components/favorites/FavoriteShareCardModal";
import {
  useGetFavoriteBooksQuery,
  useSetFavoriteMutation,
} from "@/store/api/apiSlice";
import { apiErrorMessage, describeLoadError } from "@/store/api/errors";
import {
  FAVORITES_UPDATED_EVENT,
  notifyFavoritesUpdated,
} from "@/lib/events";
import { BookGridItem } from "@/types";
import FavoritePicker from "@/components/favorites/FavoritePicker";
import BookCover from "@/components/ui/BookCover";
import { useToast } from "@/components/ui/Toast";

// Every book the reader pinned as a favorite, with add and remove.
export default function FavoriteBooksPage() {
  const toast = useToast();
  const [pickerOpen, setPickerOpen] = useState(false);
  const [removingId, setRemovingId] = useState<string | null>(null);
  const [sharingBook, setSharingBook] = useState<BookGridItem | null>(null);

  // Cached and refetched by RTK Query whenever a favorite or library entry changes
  const { data: favoriteRows, isLoading: loading, error: favoritesError, refetch } =
    useGetFavoriteBooksQuery();
  const [setFavorite] = useSetFavoriteMutation();

  const books = useMemo<BookGridItem[]>(
    () =>
      (favoriteRows ?? []).map(
        ({ book, status, isFavorite }) =>
          ({
            ...book,
            coverUrl: book.coverUrl ?? book.coverImage ?? null,
            status,
            isFavorite,
          }) as BookGridItem,
      ),
    [favoriteRows],
  );
  const loadError = favoritesError ? describeLoadError(favoritesError) : null;

  useEffect(() => {
    // Changed from the picker, or from another tab of the app
    const refresh = () => void refetch();
    window.addEventListener(FAVORITES_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(FAVORITES_UPDATED_EVENT, refresh);
  }, [refetch]);

  useEffect(() => {
    const openSpotlight = () => {
      if (books[0]) setSharingBook(books[0]);
    };
    window.addEventListener("bookshelf:open-favorite-share-card", openSpotlight);
    return () =>
      window.removeEventListener("bookshelf:open-favorite-share-card", openSpotlight);
  }, [books]);

  const remove = async (book: BookGridItem) => {
    if (removingId) return;
    try {
      setRemovingId(book.id);
      await setFavorite({ bookId: book.id, isFavorite: false }).unwrap();
      notifyFavoritesUpdated();
      toast.info("Removed from favorites", { description: book.title });
    } catch (err: unknown) {
      const message = apiErrorMessage(err) ?? "Please try again.";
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
            onClick={() => void refetch()}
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
          {books.map((book, index) => (
            <li key={book.id} className="min-w-0 space-y-2">
              <BookCover
                title={book.title}
                author={book.author}
                src={book.coverUrl}
                priority={index < 4}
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
          onChanged={() => void refetch()}
        />
      )}
      {sharingBook && <FavoriteShareCardModal book={sharingBook} onClose={() => setSharingBook(null)} />}
    </div>
  );
}
