"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, Loader2 } from "lucide-react";
import { fetchApi } from "@/lib/api";
import { notifyLibraryUpdated } from "@/lib/events";
import { toBookRef } from "@/lib/bookRef";
import { BookSuggestion } from "@/types";
import StarRatingInput from "@/components/library/StarRatingInput";
import BookCover from "@/components/ui/BookCover";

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
      className="sheet-backdrop fixed inset-0 z-[100] flex items-end justify-center bg-scrim/40 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="add-to-library-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="liquid-glass sheet-panel w-full max-h-[85dvh] max-w-[calc(100vw-1.5rem)] space-y-5 overflow-y-auto rounded-b-none rounded-t-2xl border border-line bg-surface p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="add-to-library-title"
              className="font-serif text-xl font-semibold tracking-tight text-ink md:text-2xl"
            >
              Add to your library
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Already read this one? Log it with the date you finished.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close"
            className="btn btn-ghost shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <BookCover
            title={book.title}
            author={book.author}
            src={book.coverImage}
            className="w-20"
          />
          <div className="min-w-0">
            <p className="line-clamp-3 font-serif text-lg font-medium leading-snug text-ink">
              {book.title}
            </p>
            <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">
              {book.author}
            </p>
          </div>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="date-read"
            className="meta block"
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
            className="field min-h-11"
          />
        </div>

        <div className="space-y-1.5">
          <span className="meta block">Your rating</span>
          <StarRatingInput value={rating} onChange={setRating} />
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="review-comments"
            className="meta block"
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
            className="field resize-none"
          />
          <p className="text-right text-xs text-muted">
            {review.length}/{MAX_REVIEW_LENGTH}
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger-soft p-3 text-sm text-danger"
          >
            {error}
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="btn btn-secondary flex-1"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="btn btn-primary flex-1"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            {saving ? "Adding..." : "Add to library"}
          </button>
        </div>
      </form>
    </div>,
    document.body,
  );
}
