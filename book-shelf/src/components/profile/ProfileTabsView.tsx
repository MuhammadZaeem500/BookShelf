"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import { FAVORITES_UPDATED_EVENT } from "@/src/app/lib/events";
import { BookGridItem, DiaryGroupItem, ReviewItem } from "@/src/types";
import BookCover from "@/src/components/ui/BookCover";

function CoverBox({
  coverUrl,
  title,
  author,
}: {
  coverUrl?: string | null;
  title: string;
  author?: string | null;
}) {
  return <BookCover title={title} author={author} src={coverUrl} />;
}

// Placeholder grid with the same shape as the real one, so nothing shifts
function CoverGridSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      className="grid grid-cols-2 gap-4 sm:grid-cols-4"
      aria-busy="true"
      aria-label="Loading"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="space-y-2">
          <div className="skeleton aspect-[2/3] w-full" />
          <div className="skeleton h-4 w-3/4" />
          <div className="skeleton h-3 w-1/2" />
        </div>
      ))}
    </div>
  );
}

export default function ProfileTabsView() {
  const [activeTab, setActiveTab] = useState<"library" | "diary" | "reviews">(
    "library",
  );

  const [favoriteBooks, setFavoriteBooks] = useState<BookGridItem[]>([]);
  const [diaryBooks, setDiaryBooks] = useState<DiaryGroupItem[]>([]);
  const [wantToReadBooks, setWantToReadBooks] = useState<BookGridItem[]>([]);
  const [diaryData, setDiaryData] = useState<DiaryGroupItem[]>([]);
  const [reviewsData, setReviewsData] = useState<ReviewItem[]>([]);

  const [isLoadingFavorites, setIsLoadingFavorites] = useState(true);
  const [isLoadingLibrary, setIsLoadingLibrary] = useState(true);
  const [isLoadingDiary, setIsLoadingDiary] = useState(true);
  const [isLoadingReviews, setIsLoadingReviews] = useState(true);

  // Fetch Favorite Books (and again whenever they change on the Favorites page)
  useEffect(() => {
    async function loadFavorites(showSpinner: boolean) {
      try {
        if (showSpinner) setIsLoadingFavorites(true);
        const data = await fetchApi<BookGridItem[]>("/users/me/favorites");
        setFavoriteBooks(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to load favorites:", err);
      } finally {
        setIsLoadingFavorites(false);
      }
    }
    loadFavorites(true);

    const refresh = () => loadFavorites(false);
    window.addEventListener(FAVORITES_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(FAVORITES_UPDATED_EVENT, refresh);
  }, []);

  // Fetch Library Data using existing endpoints safely
  useEffect(() => {
    async function loadLibraryData() {
      try {
        setIsLoadingLibrary(true);

        // Finished books from diary endpoint
        const diaryRes = await fetchApi<DiaryGroupItem[]>("/users/me/diary");
        setDiaryBooks(Array.isArray(diaryRes) ? diaryRes : []);

        // Want to read books with corrected leading slash and object structure handling
        const wantRes = await fetchApi<any>("/books/want-to-read");
        const booksArray =
          wantRes?.books || (Array.isArray(wantRes) ? wantRes : []);
        setWantToReadBooks(booksArray);
      } catch (err) {
        console.error("Failed to load library shelves:", err);
        setDiaryBooks([]);
        setWantToReadBooks([]);
      } finally {
        setIsLoadingLibrary(false);
      }
    }
    loadLibraryData();
  }, []);

  // Fetch Diary Data for the Diary Tab
  useEffect(() => {
    async function loadDiary() {
      try {
        setIsLoadingDiary(true);
        const data = await fetchApi<DiaryGroupItem[]>("/users/me/diary");
        setDiaryData(data || []);
      } catch (err) {
        console.error("Failed to load diary:", err);
      } finally {
        setIsLoadingDiary(false);
      }
    }
    loadDiary();
  }, []);

  // Fetch Reviews Data
  useEffect(() => {
    async function loadReviews() {
      try {
        setIsLoadingReviews(true);
        const data = await fetchApi<ReviewItem[]>("/users/me/reviews");
        setReviewsData(data || []);
      } catch (err) {
        console.error("Failed to load reviews:", err);
      } finally {
        setIsLoadingReviews(false);
      }
    }
    loadReviews();
  }, []);

  const countBooks = (groups: DiaryGroupItem[]) =>
    groups.reduce((n, g) => n + g.books.length, 0);

  // Live counts for the tab pills; hidden until the data has loaded
  const tabCounts: Record<"library" | "diary" | "reviews", number | null> = {
    library: isLoadingLibrary
      ? null
      : countBooks(diaryBooks) + wantToReadBooks.length,
    diary: isLoadingDiary ? null : countBooks(diaryData),
    reviews: isLoadingReviews ? null : reviewsData.length,
  };

  return (
    <div className="min-w-0 space-y-6">
      {/* Favorite Books */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif text-lg font-semibold tracking-tight text-ink md:text-xl">
            Favorite Books
          </h2>
          <Link
            href="/favorites"
            className="inline-flex min-h-10 items-center px-2 text-sm font-semibold text-accent hover:underline"
          >
            {favoriteBooks.length > 0 ? "Edit →" : "Add books →"}
          </Link>
        </div>

        {isLoadingFavorites ? (
          <CoverGridSkeleton />
        ) : favoriteBooks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-line bg-surface p-6 text-center">
            <p className="text-sm text-ink-soft">
              No favorite books pinned yet.
            </p>
            <Link
              href="/favorites"
              className="btn btn-primary btn-sm mt-3"
            >
              Add favorites
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {favoriteBooks.slice(0, 4).map((book) => (
              <div key={`fav-${book.id}`} className="min-w-0 space-y-2">
                <CoverBox
                  coverUrl={book.coverUrl}
                  title={book.title}
                  author={book.author}
                />
                <div className="min-w-0">
                  <p className="line-clamp-2 font-serif text-base font-medium leading-snug text-ink">
                    {book.title}
                  </p>
                  <p className="line-clamp-1 text-sm text-ink-soft">
                    {book.author}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Profile sections"
        className="no-scrollbar -mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1"
      >
        {(["library", "diary", "reviews"] as const).map((tab) => {
          const active = activeTab === tab;
          const count = tabCounts[tab];
          return (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab)}
              className={`inline-flex min-h-10 shrink-0 cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold capitalize transition-colors ${
                active
                  ? "bg-accent text-white shadow-sm"
                  : "bg-subtle text-ink-soft hover:text-ink"
              }`}
            >
              {tab}
              {count !== null && (
                <span
                  className={`text-xs ${active ? "text-white/80" : "text-muted"}`}
                >
                  ({count})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Library (Finished books via diary grouped format + Want to Read) */}
      {activeTab === "library" &&
        (isLoadingLibrary ? (
          <div className="space-y-6 animate-pulse">
            <div className="h-40 bg-[#EFE8DF] dark:bg-[#2C2825] rounded-3xl" />
            <div className="h-40 bg-[#EFE8DF] dark:bg-[#2C2825] rounded-3xl" />
          </div>
        ) : (
          <div className="space-y-8">
            {/* Finished Books Section */}
            <div className="space-y-3">
              <h4 className="font-serif font-bold text-lg text-[#1A1817] dark:text-[#F5F2EB]">
                Finished Books
              </h4>
              {diaryBooks.length === 0 ? (
                <p className="text-xs text-[#736B63]">
                  No finished books logged yet.
                </p>
              ) : (
                <div className="space-y-4">
                  {diaryBooks.map((group) => (
                    <div key={group.dateLabel} className="space-y-2">
                      <span className="text-[10px] font-bold tracking-wider text-[#C85A2B] uppercase">
                        {group.dateLabel}
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                        {group.books.map((book) => (
                          <div key={book.id} className="space-y-1">
                            <CoverBox
                              coverUrl={book.coverUrl}
                              title={book.title}
                            />
                            <div className="text-xs">
                              <p className="font-bold text-[#1A1817] dark:text-[#F5F2EB] truncate">
                                {book.title}
                              </p>
                              <p className="text-[#736B63] dark:text-[#A89F91] truncate">
                                {book.author}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Want to Read Section */}
            <div className="space-y-3 pt-4 border-t border-[#EFE8DF] dark:border-[#2C2825]">
              <h4 className="font-serif font-bold text-lg text-[#1A1817] dark:text-[#F5F2EB]">
                Want to Read ({wantToReadBooks.length})
              </h4>
              {wantToReadBooks.length === 0 ? (
                <p className="text-xs text-[#736B63]">
                  No wishlist books added yet.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  {wantToReadBooks.map((book, idx) => (
                    <div key={`want-${book.id || idx}`} className="space-y-1">
                      <CoverBox
                        coverUrl={book.coverUrl}
                        title={book.title}
                      />
                      <div className="text-xs">
                        <p className="font-bold text-[#1A1817] dark:text-[#F5F2EB] truncate">
                          {book.title}
                        </p>
                        <p className="text-[#736B63] dark:text-[#A89F91] truncate">
                          {book.author}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ))}

      {/* Tab 2: Diary */}
      {activeTab === "diary" &&
        (isLoadingDiary ? (
          <div className="space-y-4 animate-pulse">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="h-24 bg-[#EFE8DF] dark:bg-[#2C2825] rounded-2xl"
              />
            ))}
          </div>
        ) : diaryData.length === 0 ? (
          <div className="p-8 text-center bg-[#FAF7F2] dark:bg-[#1A1816] border border-[#E8E0D5] dark:border-[#2C2825] rounded-3xl">
            <p className="text-xs text-[#736B63]">
              No reading diary entries found.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {diaryData.map((group) => (
              <div key={group.dateLabel} className="space-y-3">
                <div className="flex items-center gap-4">
                  <span className="text-xs font-bold tracking-wider text-[#C85A2B] uppercase shrink-0">
                    {group.dateLabel}
                  </span>
                  <div className="h-[1px] w-full bg-[#EFE8DF] dark:bg-[#2C2825]" />
                </div>

                {group.books.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-start gap-4 p-3 bg-[#FAF7F2] dark:bg-[#1A1816] border border-[#E8E0D5] dark:border-[#2C2825] rounded-2xl"
                  >
                    <div className="w-20 h-28 rounded-lg shrink-0 overflow-hidden bg-[#EFE8DF] dark:bg-[#2C2825] border border-black/10">
                      {b.coverUrl && (
                        <img
                          src={b.coverUrl}
                          alt={b.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-serif font-bold text-base text-[#1A1817] dark:text-[#F5F2EB]">
                        {b.title}
                      </h4>
                      <p className="text-xs text-[#736B63] dark:text-[#A89F91]">
                        {b.author}
                      </p>
                      <div className="flex items-center gap-1 text-xs text-[#8C837A] pt-1">
                        <div className="flex text-[#C85A2B]">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-3 h-3 ${i < b.rating ? "fill-[#C85A2B]" : "text-[#E0D8CE]"}`}
                            />
                          ))}
                        </div>
                        <span>· {b.pages} pages</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        ))}

      {/* Tab 3: Reviews */}
      {activeTab === "reviews" &&
        (isLoadingReviews ? (
          <div className="space-y-4 animate-pulse">
            {[...Array(3)].map((_, i) => (
              <div
                key={i}
                className="h-32 bg-[#EFE8DF] dark:bg-[#2C2825] rounded-3xl"
              />
            ))}
          </div>
        ) : reviewsData.length === 0 ? (
          <div className="p-8 text-center bg-[#FAF7F2] dark:bg-[#1A1816] border border-[#E8E0D5] dark:border-[#2C2825] rounded-3xl">
            <p className="text-xs text-[#736B63]">No reviews logged yet.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {reviewsData.map((rev) => (
              <div
                key={rev.id}
                className="p-5 bg-[#FAF7F2] dark:bg-[#1A1816] border border-[#E8E0D5] dark:border-[#2C2825] rounded-3xl space-y-3"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-24 rounded-md shrink-0 overflow-hidden bg-[#EFE8DF] dark:bg-[#2C2825] border border-black/10">
                      {rev.coverUrl && (
                        <img
                          src={rev.coverUrl}
                          alt={rev.title}
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div>
                      <h4 className="font-serif font-bold text-base text-[#1A1817] dark:text-[#F5F2EB]">
                        {rev.title}
                      </h4>
                      <p className="text-xs text-[#736B63] dark:text-[#A89F91]">
                        {rev.author}
                      </p>
                      <div className="flex text-[#C85A2B] pt-0.5">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className={`w-3 h-3 ${i < rev.rating ? "fill-[#C85A2B]" : "text-[#E0D8CE]"}`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                  <span className="text-xs text-[#8C837A]">
                    {rev.dateLabel}
                  </span>
                </div>
                <p className="text-xs italic text-[#524B45] dark:text-[#C5BCB3] leading-relaxed">
                  {rev.reviewText}
                </p>
              </div>
            ))}
          </div>
        ))}
    </div>
  );
}
