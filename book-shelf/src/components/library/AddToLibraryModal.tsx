"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Loader2 } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import { notifyLibraryUpdated } from "@/src/app/lib/events";
import { toBookRef } from "@/src/app/lib/bookRef";
import { BookSuggestion } from "@/src/types";
import StarRatingInput from "@/src/components/library/StarRatingInput";

const MAX_REVIEW_LENGTH = 500;

// Local calendar date as YYYY-MM-DD (what <input type="date"> uses)
function todayISO() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

interface AddToLibraryModalProps {
  book: BookSuggestion;
  onClose: () => void;
  onAdded: (book: BookSuggestion) => void;
}

// For books the reader finished before joining the app: log them with the
// date they were read, an optional star rating and an optional review.
export default function AddToLibraryModal({
  book,
  onClose,
  onAdded,
}: AddToLibraryModalProps) {
  const today = todayISO();
  const [dateRead, setDateRead] = useState(today);
  const [rating, setRating] = useState(0);
  const [review, setReview] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, saving]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;

    if (!dateRead) {
      setError("Please choose the date you read this book.");
      return;
    }
    if (dateRead > today) {
      setError("The date read can't be in the future.");
      return;
    }

    try {
      setSaving(true);
      setError(null);

      await fetchApi("/books/add", {
        method: "POST",
        body: JSON.stringify({
          ...toBookRef(book),
          status: "READ",
          finishedAt: dateRead,
          ...(rating > 0 ? { rating } : {}),
          ...(review.trim() ? { review: review.trim() } : {}),
        }),
      });

      notifyLibraryUpdated();
      onAdded(book);
    } catch (err: any) {
      setError(err?.message || "Could not add this book. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  if (!mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-to-library-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#FAF7F2] dark:bg-[#1D1A18] border border-[#E8E0D5] dark:border-[#2E2926] rounded-3xl p-6 space-y-5 shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="add-to-library-title"
              className="font-serif font-bold text-2xl text-[#1A1817] dark:text-[#F5F2EB]"
            >
              Add to your library
            </h2>
            <p className="text-xs text-[#736B63] mt-1">
              Already read this one? Log it with the date you finished.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="p-1.5 rounded-full text-[#736B63] hover:bg-[#EFE8DF] cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-20 h-28 rounded-lg overflow-hidden shrink-0 bg-[#EFE8DF] border border-black/10 shadow-sm flex items-center justify-center">
            {book.coverImage ? (
              <img
                src={book.coverImage}
                alt={book.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-[9px] font-semibold text-[#8C837A]">
                No cover
              </span>
            )}
          </div>
          <div className="min-w-0">
            <p className="font-serif font-bold text-lg leading-tight text-[#1A1817] dark:text-[#F5F2EB]">
              {book.title}
            </p>
            <p className="text-xs text-[#736B63] mt-0.5">{book.author}</p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="date-read"
            className="block text-xs font-semibold text-[#736B63]"
          >
            Date read *
          </label>
          <input
            id="date-read"
            type="date"
            value={dateRead}
            max={today}
            min="1900-01-01"
            onChange={(e) => setDateRead(e.target.value)}
            required
            className="w-full bg-white dark:bg-[#2E2926] border border-[#E8E0D5] dark:border-[#3D3733] rounded-xl px-3 py-2.5 text-sm text-[#1A1817] dark:text-[#F5F2EB] focus:outline-none focus:border-[#C85A2B] focus:ring-1 focus:ring-[#C85A2B]"
          />
        </div>

        <div className="space-y-1.5">
          <span className="block text-xs font-semibold text-[#736B63]">
            Your rating
          </span>
          <StarRatingInput value={rating} onChange={setRating} />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="review-comments"
            className="block text-xs font-semibold text-[#736B63]"
          >
            Review comments
          </label>
          <textarea
            id="review-comments"
            value={review}
            onChange={(e) => setReview(e.target.value)}
            maxLength={MAX_REVIEW_LENGTH}
            rows={4}
            placeholder="What did you think? (optional)"
            className="w-full resize-none bg-white dark:bg-[#2E2926] border border-[#E8E0D5] dark:border-[#3D3733] rounded-xl px-3 py-2.5 text-sm text-[#1A1817] dark:text-[#F5F2EB] placeholder-[#A09589] focus:outline-none focus:border-[#C85A2B] focus:ring-1 focus:ring-[#C85A2B]"
          />
          <p className="text-[11px] text-right text-[#8C837A]">
            {review.length}/{MAX_REVIEW_LENGTH}
          </p>
        </div>

        {error && (
          <div className="p-3 text-xs bg-red-50 text-red-600 border border-red-200 rounded-xl">
            {error}
          </div>
        )}

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="flex-1 py-2.5 border border-[#E0D8CE] text-[#736B63] text-sm font-semibold rounded-xl hover:bg-[#EFE8DF] disabled:opacity-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex-1 py-2.5 flex items-center justify-center gap-2 bg-[#C85A2B] hover:bg-[#b04d23] text-white text-sm font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {saving && <Loader2 className="w-4 h-4 animate-spin" />}
            {saving ? "Adding..." : "Add to library"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
