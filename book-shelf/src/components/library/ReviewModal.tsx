"use client";

import { useState } from "react";
import { X, Loader2 } from "lucide-react";
import { fetchApi } from "@/lib/api";
import StarRatingInput from "@/components/library/StarRatingInput";
import BookCover from "@/components/ui/BookCover";

const MAX_REVIEW_LENGTH = 500;

interface SaveResponse {
  avgRating?: number | null;
  ratingCount?: number;
}

export interface ReviewModalProps {
  bookId: string;
  title: string;
  author?: string;
  coverUrl?: string | null;
  initialRating?: number;
  initialReview?: string;
  mode?: "finish" | "edit";
  onClose: () => void;
  onSaved: (data: { rating: number; review: string }) => void;
}

export default function ReviewModal({
  bookId,
  title,
  author,
  coverUrl,
  initialRating = 0,
  initialReview = "",
  mode = "finish",
  onClose,
  onSaved,
}: ReviewModalProps) {
  const [rating, setRating] = useState(initialRating);
  const [review, setReview] = useState(initialReview);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SaveResponse | null>(null);

  const trimmed = review.trim();
  const canSave = !saving && (rating > 0 || trimmed.length > 0);

  const handleSave = async () => {
    if (!canSave) return;
    try {
      setSaving(true);
      setError(null);
      const res = await fetchApi<SaveResponse>(`/reviews/book/${bookId}`, {
        method: "PUT",
        body: JSON.stringify({
          ...(rating > 0 ? { rating } : {}),
          content: trimmed,
        }),
      });
      setSaved(res ?? {});
    } catch (err: any) {
      setError(err?.message || "Could not save your review. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const handleDone = () => onSaved({ rating, review: trimmed });
  const handleDismiss = () => (saved ? handleDone() : onClose());

  return (
    <div
      className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-scrim/40 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) handleDismiss();
      }}
    >
      <div className="liquid-glass sheet-panel w-full max-h-[85dvh] max-w-[calc(100vw-1.5rem)] space-y-5 overflow-y-auto rounded-b-none rounded-t-2xl border border-line bg-surface p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-2xl sm:max-w-lg sm:rounded-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2
              id="review-modal-title"
              className="font-serif text-xl font-semibold tracking-tight text-ink md:text-2xl"
            >
              {mode === "finish" ? "How was the book?" : "Edit your review"}
            </h2>
            {mode === "finish" && (
              <p className="mt-1 text-sm text-ink-soft">
                You finished it! Rate it and share a few thoughts.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close"
            className="btn btn-ghost shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <BookCover
            title={title}
            author={author}
            src={coverUrl}
            className="w-24"
          />
          <div className="min-w-0">
            <p className="line-clamp-3 font-serif text-lg font-medium leading-snug text-ink">
              {title}
            </p>
            {author && (
              <p className="mt-0.5 line-clamp-1 text-sm text-ink-soft">
                {author}
              </p>
            )}
          </div>
        </div>

        {saved ? (
          <div className="space-y-4">
            <div className="rounded-xl border border-line bg-subtle p-4 text-sm text-ink-soft">
              Thanks for your review!
              {typeof saved.avgRating === "number" && (
                <span>
                  {" "}
                  This book&apos;s average rating is now{" "}
                  <strong className="text-want">
                    {saved.avgRating.toFixed(1)} ★
                  </strong>{" "}
                  from {saved.ratingCount ?? 1}{" "}
                  {saved.ratingCount === 1 ? "rating" : "ratings"}.
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleDone}
              className="btn btn-primary w-full"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <StarRatingInput value={rating} onChange={setRating} />

            <div className="space-y-1.5">
              <textarea
                value={review}
                onChange={(e) => setReview(e.target.value)}
                maxLength={MAX_REVIEW_LENGTH}
                rows={4}
                aria-label="Your review"
                placeholder="How was the book? Write a few lines..."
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
                className="btn btn-secondary flex-1"
              >
                {mode === "finish" ? "Skip for now" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!canSave}
                className="btn btn-primary flex-1"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                {saving ? "Saving..." : "Save review"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
