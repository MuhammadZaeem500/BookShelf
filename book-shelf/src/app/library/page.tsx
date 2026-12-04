"use client";

import { useState, useEffect } from "react";
import { SlidersHorizontal, Star, Loader2 } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import { LIBRARY_UPDATED_EVENT } from "@/src/app/lib/events";
import ReviewModal from "@/src/components/library/ReviewModal";
import EntryMenu from "@/src/components/library/EntryMenu";
import { useToast } from "@/src/components/ui/Toast";
import type { DiaryGroupItem } from "@/src/types";

interface BookToDelete {
  bookId: string;
  title: string;
}

export default function MyLibrary() {
  const toast = useToast();
  const [selectedMonth, setSelectedMonth] = useState<string>("All");
  const [libraryGroups, setLibraryGroups] = useState<DiaryGroupItem[]>([]);
  const [availableMonths, setAvailableMonths] = useState<string[]>([]);
  const [totalBooksRead, setTotalBooksRead] = useState<number>(0);
  const [loading, setLoading] = useState<boolean>(true);

  const [editingBook, setEditingBook] = useState<DiaryGroupItem["books"][0] | null>(null);
  const [deletingBook, setDeletingBook] = useState<BookToDelete | null>(null);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const handleConfirmDelete = async () => {
    if (!deletingBook?.bookId) return;
    try {
      setIsDeleting(true);
      setDeleteError(null);
      await fetchApi(`/books/${deletingBook.bookId}`, { method: "DELETE" });
      toast.info("Removed from your library", {
        description: deletingBook.title,
      });
      setDeletingBook(null);
      await loadLibraryData();
    } catch (err: unknown) {
      const message =
        err && typeof err === "object" && "message" in err
          ? (err as { message: string }).message
          : "Could not delete this entry.";
      setDeleteError(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const loadLibraryData = async () => {
    try {
      setLoading(true);
      const response = await fetchApi<DiaryGroupItem[]>("/users/me/diary");
      const diaryGroups = Array.isArray(response) ? response : [];

      let count = 0;
      diaryGroups.forEach((group) => {
        if (group.books) count += group.books.length;
      });
      setTotalBooksRead(count);

      const monthsSet = new Set<string>();
      diaryGroups.forEach((group) => {
        if (group.dateLabel) {
          monthsSet.add(group.dateLabel);
        }
      });

      setAvailableMonths(["All", ...Array.from(monthsSet)]);

      const filteredGroups =
        selectedMonth === "All"
          ? diaryGroups
          : diaryGroups.filter((group) => group.dateLabel === selectedMonth);

      setLibraryGroups(filteredGroups);
    } catch (err: unknown) {
      console.error("Failed to fetch library data:", err);
      setLibraryGroups([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLibraryData();

    // A book was logged as read from the search bar
    window.addEventListener(LIBRARY_UPDATED_EVENT, loadLibraryData);
    return () =>
      window.removeEventListener(LIBRARY_UPDATED_EVENT, loadLibraryData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedMonth]);

  return (
    <div className="w-full max-w-5xl mx-auto p-4 sm:p-8 space-y-8 text-[#1A1817]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="font-serif text-3xl sm:text-4xl font-bold text-[#1A1817]">
            My Library
          </h1>
          <p className="text-sm text-[#736B63]">
            {totalBooksRead} books logged · reading diary
          </p>
        </div>

        <button
          type="button"
          onClick={loadLibraryData}
          className="self-start sm:self-auto flex items-center gap-2 px-4 py-2.5 bg-[#FAF7F2] border border-[#E0D8CE] rounded-full text-xs font-semibold text-[#524B45] hover:bg-[#EFE3D8] transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#524B45]" />
          Refresh library
        </button>
      </div>

      {availableMonths.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
          {availableMonths.map((month) => (
            <button
              key={month}
              onClick={() => setSelectedMonth(month)}
              className={`px-5 py-2.5 rounded-full text-xs sm:text-sm font-medium transition-all shrink-0 cursor-pointer ${
                selectedMonth === month
                  ? "bg-[#C85A2B] text-white shadow-xs"
                  : "bg-[#FAF7F2] text-[#524B45] border border-[#E0D8CE] hover:bg-[#EFE3D8]"
              }`}
            >
              {month}
            </button>
          ))}
        </div>
      )}

      {loading ? (
        <div className="flex flex-col items-center justify-center py-16 space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-[#C85A2B]" />
          <p className="text-xs text-[#8C837A]">
            Loading your reading history...
          </p>
        </div>
      ) : libraryGroups.length === 0 ? (
        <div className="p-12 text-center bg-[#FAF7F2] border border-[#EFE8DF] rounded-3xl space-y-2">
          <h3 className="font-serif font-bold text-lg text-[#1A1817]">
            No books found
          </h3>
          <p className="text-xs text-[#736B63]">
            You haven&apos;t logged any books for this selection yet.
          </p>
        </div>
      ) : (
        <div className="space-y-8 pt-2">
          {libraryGroups.map((group, groupIndex) => (
            <div key={group.dateLabel || groupIndex} className="space-y-4">
              <div className="flex items-center gap-4">
                <span className="text-xs font-bold tracking-wider text-[#C85A2B] uppercase shrink-0">
                  {group.dateLabel}
                </span>
                <div className="h-px w-full bg-[#EFE8DF]" />
              </div>

              <div className="space-y-6">
                {group.books?.map((book: DiaryGroupItem["books"][0], bookIndex: number) => (
                  <div
                    key={book.id || bookIndex}
                    className="flex items-start gap-4 sm:gap-6 group"
                  >
                    {book.coverUrl ? (
                      <img
                        src={book.coverUrl}
                        alt={book.title}
                        className="w-28 sm:w-36 h-40 sm:h-52 object-cover rounded-lg shadow-md border border-black/10 shrink-0"
                      />
                    ) : (
                      <div className="relative w-28 sm:w-36 h-40 sm:h-52 rounded-lg bg-[#EFE8DF] p-2 flex items-center justify-center shrink-0 shadow-md border border-black/10">
                        <span className="text-[8px] font-semibold text-[#8C837A] text-center leading-tight">
                          No cover
                        </span>
                      </div>
                    )}

                    <div className="flex-1 min-w-0 space-y-1.5 pt-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="font-serif font-bold text-lg sm:text-xl text-[#1A1817] group-hover:text-[#C85A2B] transition-colors leading-tight">
                            {book.title}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#736B63]">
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

                      <div className="flex flex-wrap items-center gap-2 pt-1 text-xs text-[#8C837A]">
                        <div className="flex items-center gap-0.5">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={`w-4 h-4 ${
                                i < (book.rating || 0)
                                  ? "text-[#C85A2B] fill-[#C85A2B]"
                                  : "text-[#E0D8CE] fill-[#E0D8CE]"
                              }`}
                            />
                          ))}
                        </div>

                        <span>·</span>
                        <span>{book.pages || 300} pages</span>
                      </div>

                      {book.review ? (
                        <p className="text-sm italic text-[#524B45] leading-relaxed pt-1 max-w-2xl wrap-break-word">
                          &ldquo;{book.review}&rdquo;
                        </p>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setEditingBook(book)}
                          className="text-xs font-semibold text-[#C85A2B] hover:underline pt-1 cursor-pointer"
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
            loadLibraryData();
          }}
        />
      )}

      {deletingBook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm bg-[#FAF7F2] border border-[#E8E0D5] rounded-3xl p-6 space-y-4 shadow-2xl">
            <h3 className="font-serif font-bold text-xl text-[#1A1817]">
              Delete this entry?
            </h3>
            <p className="text-sm text-[#736B63] leading-relaxed">
              <strong className="text-[#1A1817]">{deletingBook.title}</strong>{" "}
              will be removed from your library, along with your rating and
              review. This can&apos;t be undone.
            </p>
            {deleteError && (
              <div className="p-3 text-xs bg-red-50 text-red-600 border border-red-200 rounded-xl">
                {deleteError}
              </div>
            )}
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => setDeletingBook(null)}
                disabled={isDeleting}
                className="flex-1 py-2.5 border border-[#E0D8CE] text-[#736B63] text-sm font-semibold rounded-xl hover:bg-[#EFE8DF] disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
                className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white text-sm font-semibold rounded-xl disabled:opacity-50 cursor-pointer"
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