"use client";

import { useState, useEffect, useMemo } from "react";
import { coverSrc } from "@/lib/covers";
import { SlidersHorizontal, Star, Loader2 } from "lucide-react";
import { useGetDiaryQuery, useGetReadingBooksQuery, useRemoveBookMutation } from "@/store/api/apiSlice";
import { apiErrorMessage } from "@/store/api/errors";
import { LIBRARY_UPDATED_EVENT } from "@/lib/events";
import ReviewModal from "@/components/library/ReviewModal";
import EntryMenu from "@/components/library/EntryMenu";
import { useToast } from "@/components/ui/Toast";
import type { DiaryGroupItem } from "@/types";

interface BookToDelete {
  bookId: string;
  title: string;
}

export default function MyLibrary() {
  const toast = useToast();
  const [selectedMonth, setSelectedMonth] = useState<string>("All");
  // The diary is cached by RTK Query; deletes and other shelf changes refetch it
  const { data: diary, isLoading: loading, refetch } = useGetDiaryQuery();
  const { data: readingRows = [] } = useGetReadingBooksQuery();
  const [tab, setTab] = useState<"finished" | "reading" | null>(null);
  const [removeBook] = useRemoveBookMutation();

  const totalBooksRead = useMemo(
    () => (diary ?? []).reduce((count, group) => count + (group.books?.length ?? 0), 0),
    [diary],
  );
  // Finished books are the diary. With nothing finished yet but a book in
  // progress, open on Reading instead of an empty page.
  const activeTab = tab ?? (totalBooksRead === 0 && readingRows.length > 0 ? "reading" : "finished");
  const availableMonths = useMemo(() => {
    const months = new Set<string>();
    (diary ?? []).forEach((group) => {
      if (group.dateLabel) months.add(group.dateLabel);
    });
    return ["All", ...Array.from(months)];
  }, [diary]);
  const libraryGroups = useMemo(() => {
    const groups = diary ?? [];
    return selectedMonth === "All"
      ? groups
      : groups.filter((group) => group.dateLabel === selectedMonth);
  }, [diary, selectedMonth]);

  const [editingBook, setEditingBook] = useState<DiaryGroupItem["books"][0] | null>(null);
  const [deletingBook, setDeletingBook] = useState<BookToDelete | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    if (!deletingBook?.bookId) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      await removeBook(deletingBook.bookId).unwrap();
      toast.info("Removed from your library", {
        description: deletingBook.title,
      });
      setDeletingBook(null);
    } catch (err: unknown) {
      const message = apiErrorMessage(err) ?? "Could not delete this entry.";
      setDeleteError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  useEffect(() => {
    // A book was logged as read from the search bar
    const refresh = () => void refetch();
    window.addEventListener(LIBRARY_UPDATED_EVENT, refresh);
    return () => window.removeEventListener(LIBRARY_UPDATED_EVENT, refresh);
  }, [refetch]);

  return (
    <div className="w-full max-w-5xl mx-auto p-4 sm:p-8 space-y-8 text-ink">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-ink">
            My Library
          </h1>
          <p className="text-sm text-ink-soft">
            {totalBooksRead} finished · {readingRows.length} reading
          </p>
        </div>

        <button
          type="button"
          onClick={() => void refetch()}
          className="self-start sm:self-auto flex min-h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-surface px-4 py-2.5 text-xs font-semibold text-ink-soft transition-colors hover:bg-subtle"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-ink-soft" />
          Refresh library
        </button>
      </div>

      <div role="tablist" aria-label="Library sections" className="flex gap-2">
        {(["finished", "reading"] as const).map((key) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={activeTab === key}
            onClick={() => setTab(key)}
            className={`rounded-full px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              activeTab === key
                ? "bg-accent text-on-accent shadow-xs"
                : "bg-canvas text-ink-soft border border-line hover:bg-subtle"
            }`}
          >
            {key === "finished" ? `Finished (${totalBooksRead})` : `Reading (${readingRows.length})`}
          </button>
        ))}
      </div>

      {activeTab === "finished" && availableMonths.length > 1 && (
        <div className="flex min-w-0 items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {availableMonths.map((month) => (
            <button
              key={month}
              onClick={() => setSelectedMonth(month)}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-all shrink-0 cursor-pointer ${
                selectedMonth === month
                  ? "bg-accent text-on-accent shadow-xs"
                  : "bg-canvas text-ink-soft border border-line hover:bg-subtle"
              }`}
            >
              {month}
            </button>
          ))}
        </div>
      )}

      {activeTab === "reading" ? (
        readingRows.length === 0 ? (
          <div className="p-12 text-center bg-surface border border-line rounded-3xl space-y-2">
            <p className="text-xs text-ink-soft">
              No books in progress. Start one from the dashboard or search.
            </p>
          </div>
        ) : (
          <ul className="grid gap-4 sm:grid-cols-2">
            {readingRows.map((row) => {
              const pagesRead = row.pagesRead ?? 0;
              const total = row.book.pageCount ?? null;
              return (
                <li key={row.bookId} className="min-w-0 rounded-2xl border border-line bg-surface p-4 space-y-1">
                  <p className="font-serif font-semibold text-ink break-words">{row.book.title}</p>
                  <p className="text-xs text-ink-soft break-words">{row.book.author}</p>
                  <p className="text-xs text-ink-soft">
                    {total
                      ? `Page ${pagesRead.toLocaleString()} of ${total.toLocaleString()}`
                      : `Page ${pagesRead.toLocaleString()} · page count unknown`}
                  </p>
                </li>
              );
            })}
          </ul>
        )
      ) : loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-accent" />
          <p className="text-xs text-muted">
            Loading your reading history...
          </p>
        </div>
      ) : libraryGroups.length === 0 ? (
        <div className="p-12 text-center bg-surface border border-line rounded-3xl space-y-2">
          <h2 className="font-serif font-bold text-lg text-ink">
            No books found
          </h2>
          <p className="text-xs text-ink-soft">
            You haven&apos;t logged any books for this selection yet.
          </p>
        </div>
      ) : (
        <div className="space-y-8 pt-2">
          {libraryGroups.map((group, groupIndex) => (
            <div key={group.dateLabel || groupIndex} className="space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold tracking-wider text-accent uppercase shrink-0">
                  {group.dateLabel}
                </span>
                <div className="h-px w-full bg-subtle" />
              </div>

              <div className="space-y-6">
                {group.books?.map((book: DiaryGroupItem["books"][0], bookIndex: number) => (
                  <div
                    key={book.id || bookIndex}
                    className="flex items-start gap-4 sm:gap-6 group"
                  >
                    {book.coverUrl ? (
                      <img
                        src={coverSrc(book.coverUrl) ?? undefined}
                        alt={book.title}
                        decoding="async"
                        loading={bookIndex < 4 ? "eager" : "lazy"}
                        fetchPriority={bookIndex === 0 ? "high" : "auto"}
                        className="w-28 sm:w-36 h-40 sm:h-52 object-cover rounded-lg shadow-md border border-black/10 shrink-0"
                      />
                    ) : (
                      <div className="relative w-28 sm:w-36 h-40 sm:h-52 rounded-lg bg-subtle p-2 flex items-center justify-center shrink-0 shadow-md border border-black/10">
                        <span className="text-[13px] font-semibold text-muted text-center leading-tight">
                          No cover
                        </span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-1.5 pt-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h2 className="font-serif font-bold text-lg sm:text-xl text-ink group-hover:text-accent transition-colors leading-tight">
                            {book.title}
                          </h2>
                          <p className="text-xs sm:text-sm text-ink-soft">
                            {book.author}
                          </p>
                        </div>
                        <EntryMenu
                          onEdit={() => setEditingBook(book)}
                          onDelete={() => {
                            setDeleteError(null);
                            const targetId = book.bookId ?? book.id;
                            if (targetId) {
                              setDeletingBook({ bookId: targetId, title: book.title });
                            }
                          }}
                        />
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-muted">
                        <div className="flex items-center gap-0.5">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < (book.rating || 0)
                                  ? "text-accent fill-accent-secondary"
                                  : "text-line fill-subtle"
                              }`}
                            />
                          ))}
                        </div>

                        <span>·</span>
                        <span>{book.pages ? `${book.pages} pages` : "Page count unknown"}</span>
                      </div>

                      {book.review ? (
                        <p className="text-sm italic text-ink-soft leading-relaxed pt-1 max-w-2xl wrap-break-word">
                          &ldquo;{book.review}&rdquo;
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingBook(book)}
                          className="text-xs font-semibold text-accent hover:underline pt-1 cursor-pointer"
                        >
                          + Add a review
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {editingBook && editingBook.bookId && (
        <ReviewModal
          bookId={editingBook.bookId}
          title={editingBook.title}
          author={editingBook.author}
          coverUrl={editingBook.coverUrl}
          initialRating={editingBook.rating || 0}
          initialReview={editingBook.review || ""}
          mode="edit"
          onClose={() => setEditingBook(null)}
          onSaved={() => {
            setEditingBook(null);
            void refetch();
          }}
        />
      )}

      {deletingBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/50 backdrop-blur-xs p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-[calc(100vw-2rem)] sm:max-w-sm bg-surface border border-line rounded-3xl p-4 sm:p-6 space-y-4 shadow-2xl">
            <h2 className="font-serif font-bold text-xl text-ink">
              Delete this entry?
            </h2>
            <p className="text-sm text-ink-soft leading-relaxed">
              <strong className="text-ink">{deletingBook.title}</strong>{" "}
              will be removed from your library, along with your rating and
              review. This can&apos;t be undone.
            </p>
            {deleteError && (
              <div className="p-3 text-xs bg-danger-soft text-danger border border-danger/30 rounded-xl">
                {deleteError}
              </div>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeletingBook(null)}
                disabled={isDeleting}
                className="flex-1 py-2.5 border border-line text-ink-soft text-sm font-semibold rounded-xl hover:bg-subtle disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 py-2.5 bg-danger hover:bg-danger-hover text-white text-sm font-semibold rounded-xl disabled:opacity-50 cursor-pointer"
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
