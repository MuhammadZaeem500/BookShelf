"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/context/AuthContext";
import Link from "next/link";
import BooksCard from "@/components/home/BooksCard";
import dynamic from "next/dynamic";
// Opened on demand only, so it stays out of the first load
const RecommendationBreakdownModal = dynamic(() => import("@/components/recommended/RecommendationBreakdownModal"), { ssr: false });
import { notifyLibraryUpdated } from "@/lib/events";
import ContinueReadingCard from "@/components/home/ContinueReadingCard";
import FriendActivityCard from "@/components/home/FriendActivityCard";
import RecommendedBookCard from "@/components/home/RecommendedBookCard";
import { fetchApi } from "@/lib/api";
import { useToast } from "@/components/ui/Toast";
import {
  FOLLOWING_UPDATED_EVENT,
  LIBRARY_UPDATED_EVENT,
} from "@/lib/events";
import {
  PopularBook,
  ActivityApiResponse,
  FriendActivityProps,
  CurrentlyReading,
  RecommendedBook,
  BookGridItem,
} from "@/types";

const avatarColors = [
  "var(--avatar-1)",
  "var(--avatar-2)",
  "var(--avatar-3)",
  "var(--avatar-4)",
  "var(--avatar-5)",
  "var(--avatar-6)",
];

const formatTimeAgo = (dateString: string) => {
  const diffInSeconds = Math.floor(
    (new Date().getTime() - new Date(dateString).getTime()) / 1000,
  );
  if (diffInSeconds < 3600)
    return `${Math.max(1, Math.floor(diffInSeconds / 60))}m ago`;
  if (diffInSeconds < 86400)
    return `${Math.floor(diffInSeconds / 3600)}h ago`;
  return `${Math.floor(diffInSeconds / 86400)}d ago`;
};

// Same footprint as ContinueReadingCard (432px tall on phones, 368px from sm
// up), so the sections below don't move when the real card replaces it.
function HeroSkeleton() {
  return (
    <div
      aria-hidden="true"
      className="liquid-glass relative overflow-hidden rounded-2xl bg-subtle p-5 shadow-xl sm:p-6 min-h-[432px] sm:min-h-[368px]"
    >
      <div className="flex flex-col items-start gap-6 sm:flex-row sm:items-center">
        <div className="mx-auto h-64 w-44 shrink-0 animate-pulse rounded-xl bg-canvas sm:mx-0 sm:h-80 sm:w-52" />
        <div className="w-full flex-1 space-y-4">
          <div className="h-3 w-32 animate-pulse rounded bg-canvas" />
          <div className="h-8 w-3/4 animate-pulse rounded bg-canvas" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-canvas" />
          <div className="h-4 w-full animate-pulse rounded bg-canvas" />
          <div className="h-10 w-full animate-pulse rounded-full bg-canvas" />
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  const { token } = useAuth();
  const toast = useToast();
  const [currentlyReading, setCurrentlyReading] = useState<CurrentlyReading | null>(null);
  const [popularBooks, setPopularBooks] = useState<PopularBook[]>([]);
  const [selectedPopular, setSelectedPopular] = useState<PopularBook | null>(null);
  const [savingPopular, setSavingPopular] = useState(false);
  const [recommendedBooks, setRecommendedBooks] = useState<RecommendedBook[]>([]);
  const [friendsActivity, setFriendsActivity] = useState<FriendActivityProps[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // States for database books modal
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [databaseBooks, setDatabaseBooks] = useState<BookGridItem[]>([]);
  const [loadingBooks, setLoadingBooks] = useState<boolean>(false);

  const loadDashboardData = async () => {
    try {
      setLoading(true);

      const [readingRes, popularRes, activityRes, recommendedRes] =
        await Promise.allSettled([
          fetchApi<CurrentlyReading>("/users/me/currently-reading"),
          fetchApi<PopularBook[]>("/reviews/popular?limit=8"),
          fetchApi<ActivityApiResponse>("/activities?limit=10&page=1"),
          fetchApi<RecommendedBook[]>("/books/recommended"),
        ]);

      if (readingRes.status === "fulfilled" && readingRes.value) {
        setCurrentlyReading(readingRes.value);
      } else {
        setCurrentlyReading(null);
      }

      if (
        popularRes.status === "fulfilled" &&
        Array.isArray(popularRes.value)
      ) {
        setPopularBooks(popularRes.value);
      }

      if (
        recommendedRes.status === "fulfilled" &&
        Array.isArray(recommendedRes.value)
      ) {
        setRecommendedBooks(recommendedRes.value);
      }

      if (activityRes.status === "fulfilled" && activityRes.value?.data) {
        const rawActivities = activityRes.value.data;

        const formattedFriends = rawActivities.map((act, index) => {
          const initials = act.user?.name
            ? act.user.name
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2)
            : act.user?.email
              ? act.user.email[0].toUpperCase()
              : "U";

          // Say what the friend actually did with the book. (Follows and
          // books logged as "read earlier" never reach this feed.)
          let actionText: FriendActivityProps["action"] = "is reading";
          const did = act.metadata?.actionText;
          if (act.type === "REVIEW_ADDED" || did === "reviewed") {
            actionText = "reviewed";
          } else if (did === "finished reading") {
            actionText = "finished";
          } else if (did === "added to want to read") {
            actionText = "wants to read";
          }

          return {
            initials,
            avatarBg: avatarColors[index % avatarColors.length],
            name: act.user?.name || act.user?.email || "Anonymous",
            action: actionText,
            bookTitle: act.metadata?.title || "Untitled Book",
            rating: act.metadata?.rating,
            timeAgo: formatTimeAgo(act.createdAt),
            coverImage: act.metadata?.coverImage || null,
          };
        });

        setFriendsActivity(formattedFriends);
      }
    } catch (err) {
      console.error("Failed to load dashboard data:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!token) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void loadDashboardData();

    // A book was started / logged from the search bar. The active book may have
    // changed, so close the book picker, which would otherwise cover its buttons.
    const onLibraryUpdated = () => {
      setIsSearchOpen(false);
      void loadDashboardData();
    };
    window.addEventListener(LIBRARY_UPDATED_EVENT, onLibraryUpdated);
    window.addEventListener(FOLLOWING_UPDATED_EVENT, loadDashboardData);
    return () => {
      window.removeEventListener(LIBRARY_UPDATED_EVENT, onLibraryUpdated);
      window.removeEventListener(FOLLOWING_UPDATED_EVENT, loadDashboardData);
    };
  }, []);

  const handleAddRecommended = async (book: { id?: string; title: string }) => {
    if (!book.id) return;
    try {
      // Saved by id so the exact recommended book is used (matching by title
      // can pick a different copy of the same book).
      await fetchApi("/books/add", {
        method: "POST",
        body: JSON.stringify({ bookId: book.id, status: "WANT_TO_READ" }),
      });
      toast.success("Added to Want to Read", {
        description: book.title,
        action: { label: "View list", href: "/want-to-read" },
      });
      void loadDashboardData();
    } catch (err: unknown) {
      console.error("Failed to add book:", err);
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "Please try again.";
      toast.error("Couldn't add the book", {
        description: message,
      });
    }
  };

  const handleOpenDatabaseBooks = async () => {
    setIsSearchOpen(true);
    try {
      setLoadingBooks(true);
      const response = await fetchApi<BookGridItem[] | { data: BookGridItem[] }>("/books/search?limit=50");
      const booksList = Array.isArray(response)
        ? response
        : response?.data || [];
      setDatabaseBooks(booksList);
    } catch (err) {
      console.error("Failed to fetch database books:", err);
    } finally {
      setLoadingBooks(false);
    }
  };

  const handleSelectBook = async (book: {
    id: string;
    title: string;
    author: string;
  }) => {
    try {
      await fetchApi(`/users/me/books/${book.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "READING",
        }),
      });
      toast.success("Now reading", { description: book.title });
      setIsSearchOpen(false);
      void loadDashboardData();
    } catch (err: unknown) {
      console.error("Failed to set active book:", err);
      const message = err && typeof err === "object" && "message" in err
        ? (err as { message: string }).message
        : "Please try again.";
      toast.error("Couldn't start the book", {
        description: message,
      });
    }
  };

  // Same shelf actions as the recommendations: save to Want to Read or start reading
  const addPopularToShelf = async (status: "WANT_TO_READ" | "READING") => {
    if (!selectedPopular) return;
    try {
      setSavingPopular(true);
      await fetchApi("/books/add", {
        method: "POST",
        body: JSON.stringify({ bookId: selectedPopular.id, status }),
      });
      notifyLibraryUpdated();
      setSelectedPopular(null);
      void loadDashboardData();
    } catch (err: unknown) {
      toast.error("Could not add this book", {
        description: err instanceof Error ? err.message : "Please try again.",
      });
    } finally {
      setSavingPopular(false);
    }
  };

  // The homepage shows a short preview; "See all" opens the /recommended-for-you page
  const displayedRecommendations = recommendedBooks.slice(0, 4);

  return (
    <div className="p-6 space-y-8 max-w-auto mx-auto relative">
      {/* 1. Continue Reading Section / Add Trigger */}
      {currentlyReading ? (
        <ContinueReadingCard
          // Remount per book so page/progress state never leaks from the
          // previous book when a new one is started from the search bar.
          key={currentlyReading.book?.id}
          bookId={currentlyReading.book?.id}
          title={currentlyReading.book?.title || "Currently Reading"}
          author={currentlyReading.book?.author || "Unknown Author"}
          description={
            currentlyReading.book?.description || "Keep up your reading momentum!"
          }
          coverImage={
            currentlyReading.book?.coverUrl ||
            null
          }
          currentPage={currentlyReading.currentPage || 0}
          totalPages={currentlyReading.totalPages ?? null}
          onProgressUpdated={loadDashboardData}
        />
      ) : loading ? (
        <HeroSkeleton />
      ) : (
        <div className="liquid-glass rounded-3xl border border-line bg-surface p-8 text-center space-y-4">
            <h3 className="font-serif font-bold text-xl text-ink">
              No active book right now
            </h3>
            <p className="text-xs text-muted max-w-sm mx-auto">
              Track your daily reading progress by picking a book from your
              database collection.
            </p>
            <button
              onClick={handleOpenDatabaseBooks}
              className="px-5 py-2.5 bg-accent text-on-accent text-sm font-semibold rounded-2xl hover:bg-accent-hover transition-colors cursor-pointer"
            >
              + Add Active Book
            </button>
          </div>
        )}

      {/* Database Books Selection Modal */}
      {isSearchOpen && (
        <div className="fixed inset-0 bg-scrim/40 z-50 flex items-center justify-center p-4">
          <div className="liquid-glass rounded-3xl w-full max-w-[calc(100vw-2rem)] sm:max-w-lg max-h-[85dvh] overflow-y-auto p-4 sm:p-6 space-y-4 flex flex-col shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="font-serif font-bold text-xl text-ink dark:text-ink">
                Select from Database Books
              </h3>
              <button
                onClick={() => setIsSearchOpen(false)}
                className="text-muted dark:text-muted hover:text-ink-soft dark:hover:text-muted font-bold text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="flex-1 overflow-y-auto space-y-3 divide-y divide-gray-100 pr-1">
              {loadingBooks ? (
                <p className="text-center text-xs text-muted py-8">
                  Loading database books...
                </p>
              ) : databaseBooks.length === 0 ? (
                <p className="text-center text-xs text-muted py-8">
                  No books found in the database.
                </p>
              ) : (
                databaseBooks.map((book) => (
                  <div
                    key={book.id}
                    className="pt-3 flex items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      {book.coverUrl ? (
                        <img
                          src={book.coverUrl}
                          alt={book.title}
                          className="w-10 h-14 object-cover rounded-md shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-14 bg-subtle rounded-md shrink-0 flex items-center justify-center text-[13px] text-muted">
                          No cover
                        </div>
                      )}
                      <div className="truncate">
                        <p className="text-sm font-semibold text-ink truncate">
                          {book.title}
                        </p>
                        <p className="text-xs text-muted truncate">
                          {book.author}
                        </p>
                      </div>
                    </div>
                    <button
                      onClick={() =>
                        handleSelectBook({
                          id: book.id,
                          title: book.title,
                          author: book.author,
                        })
                      }
                      className="px-3 py-1.5 bg-surface border border-line text-xs font-semibold text-accent rounded-lg hover:bg-accent hover:text-on-accent transition-colors shrink-0 cursor-pointer"
                    >
                      Start Reading
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. Popular This Week Section */}
      <section>
        <h2 className="text-2xl font-bold text-ink">Popular This Week</h2>
        <p className="text-sm text-ink-soft mb-6">
          Trending across your network
        </p>

        {loading ? (
          <div className="flex gap-5 overflow-x-auto pb-4">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="shrink-0 w-48 h-64 bg-canvas animate-pulse rounded-2xl"
              />
            ))}
          </div>
        ) : popularBooks.length === 0 ? (
          <div
            className="liquid-glass flex min-h-[240px] items-center justify-center rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] px-6 py-8 text-center text-[13.5px] font-medium text-[var(--text-secondary)]"
          >
            No books available this week
          </div>
        ) : (
          <div className="flex md:grid md:grid-cols-4 gap-5 overflow-x-auto snap-x snap-mandatory pb-4 scrollbar-thin">
            {popularBooks.map((card, index) => (
              <div
                key={card.id || index}
                className="shrink-0 w-50 sm:w-62.5 md:w-auto snap-center flex flex-col gap-2"
              >
                <div
                  role="button"
                  tabIndex={0}
                  aria-label={`Open ${card.title}`}
                  onClick={() => setSelectedPopular(card)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      setSelectedPopular(card);
                    }
                  }}
                  className="cursor-pointer rounded-2xl transition-transform hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-accent"
                >
                  <BooksCard
                    imageSrc={card.coverUrl || card.coverImage || ""}
                    imageAlt={card.title}
                    title={card.title}
                    author={card.author}
                  />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {selectedPopular && (
        <RecommendationBreakdownModal
          isOpen
          onClose={() => setSelectedPopular(null)}
          book={{
            id: selectedPopular.id,
            title: selectedPopular.title,
            author: selectedPopular.author,
            coverImage: selectedPopular.coverImage,
            coverUrl: selectedPopular.coverUrl,
            genre: selectedPopular.genre,
          }}
          why="Popular with readers this week."
          actions={
            <>
              <button
                type="button"
                disabled={savingPopular}
                onClick={() => addPopularToShelf("WANT_TO_READ")}
                className="btn btn-primary btn-sm"
              >
                Add to Want to Read
              </button>
              <button
                type="button"
                disabled={savingPopular}
                onClick={() => addPopularToShelf("READING")}
                className="btn btn-secondary btn-sm"
              >
                Start Reading
              </button>
            </>
          }
        />
      )}

      {/* 3. Main Grid: Friends Reading & Recommended */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 max-w-6xl mx-auto">
        {/* Friends Activity */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-serif font-bold text-2xl text-ink">
              Friends Reading
            </h3>
            <Link
              href="/activity"
              className="min-h-9 shrink-0 whitespace-nowrap text-sm font-medium text-accent hover:underline flex items-center gap-1"
            >
              See all →
            </Link>
          </div>

          <div className="bg-surface border border-line rounded-3xl overflow-hidden shadow-sm">
            {loading ? (
              <div className="p-8 text-center text-sm text-muted">
                Loading friend activities...
              </div>
            ) : friendsActivity.length === 0 ? (
              <div className="p-8 text-center text-sm text-muted">
                No recent friend activity.
              </div>
            ) : (
              friendsActivity.map((friend, index) => (
                <FriendActivityCard key={index} {...friend} />
              ))
            )}

            <div className="p-4 bg-canvas border-t border-line text-center">
              <Link
                href="/activity"
                className="text-sm font-medium text-accent hover:underline"
              >
                View all activity →
              </Link>
            </div>
          </div>
        </section>

        {/* Recommended Books Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-serif font-bold text-2xl text-ink">
                Recommended for You
              </h3>
            </div>
            <Link
              href="/recommended-for-you"
              className="shrink-0 whitespace-nowrap text-sm font-medium text-accent hover:underline"
            >
              See all →
            </Link>
          </div>

          <div className="space-y-3">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((i) => (
                  <div
                    key={i}
                    className="h-20 bg-canvas animate-pulse rounded-2xl"
                  />
                ))}
              </div>
            ) : recommendedBooks.length === 0 ? (
              <p className="text-xs text-muted">
                No new recommendations available from database.
              </p>
            ) : (
              displayedRecommendations.map((book, index) => (
                <RecommendedBookCard
                  key={book.id || index}
                  title={book.title}
                  author={book.author}
                  rating={book.rating || 4}
                  coverImage={book.coverImage || book.coverUrl || null}
                  onAdd={() => handleAddRecommended(book)}
                />
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
