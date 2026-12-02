"use client";

import { useState } from "react";
import { Star, X, Loader2 } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";

const MAX_REVIEW_LENGTH = 500;
const RATING_LABELS = ["", "Poor", "Fair", "Good", "Very good", "Excellent"];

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
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState(initialReview);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<SaveResponse | null>(null);

  const trimmed = review.trim();
  const canSave = !saving && (rating > 0 || trimmed.length > 0);
  const shownRating = hoverRating || rating;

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="review-modal-title"
    >
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto bg-[#FAF7F2] dark:bg-[#1D1A18] border border-[#E8E0D5] dark:border-[#2E2926] rounded-3xl p-6 space-y-5 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2
              id="review-modal-title"
              className="font-serif font-bold text-2xl text-[#1A1817] dark:text-[#F5F2EB]"
            >
              {mode === "finish" ? "How was the book?" : "Edit your review"}
            </h2>
            {mode === "finish" && (
              <p className="text-xs text-[#736B63] mt-1">
                You finished it! Rate it and share a few thoughts.
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={handleDismiss}
            aria-label="Close"
            className="p-1.5 rounded-full text-[#736B63] hover:bg-[#EFE8DF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex items-center gap-4">
          <div className="w-24 h-36 rounded-lg overflow-hidden shrink-0 bg-[#EFE8DF] border border-black/10 shadow-sm">
            {coverUrl && (
              <img
                src={coverUrl}
                alt={title}
                className="w-full h-full object-cover"
              />
            )}
          </div>
          <div className="min-w-0">
            <p className="font-serif font-bold text-lg leading-tight text-[#1A1817] dark:text-[#F5F2EB]">
              {title}
            </p>
            {author && <p className="text-xs text-[#736B63] mt-0.5">{author}</p>}
          </div>
        </div>

        {saved ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-[#EFE8DF]/70 border border-[#E0D8CE] text-sm text-[#524B45]">
              Thanks for your review!
              {typeof saved.avgRating === "number" && (
                <span>
                  {" "}
                  This book&apos;s average rating is now{" "}
                  <strong className="text-[#C85A2B]">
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
              className="w-full py-2.5 bg-[#C85A2B] hover:bg-[#b04d23] text-white text-sm font-semibold rounded-xl cursor-pointer"
            >
              Done
            </button>
          </div>
        ) : (
          <>
            <div className="space-y-1.5">
              <div
                className="flex items-center gap-1"
                onMouseLeave={() => setHoverRating(0)}
              >
                {[1, 2, 3, 4, 5].map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setRating(n)}
                    onMouseEnter={() => setHoverRating(n)}
                    aria-label={`${n} star${n > 1 ? "s" : ""}`}
                    className="p-0.5 cursor-pointer"
                  >
                    <Star
                      className={`w-9 h-9 transition-colors ${
                        n <= shownRating
                          ? "text-[#C85A2B] fill-[#C85A2B]"
                          : "text-[#E0D8CE] fill-[#E0D8CE]"
                      }`}
                    />
                  </button>
                ))}
              </div>
              <p className="text-xs h-4 font-medium text-[#C85A2B]">
                {RATING_LABELS[shownRating]}
              </p>
            </div>

            <div className="space-y-1.5">
              <textarea
                value={review}
                onChange={(e) => setReview(e.target.value)}
                maxLength={MAX_REVIEW_LENGTH}
                rows={4}
                placeholder="How was the book? Write a few lines..."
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
                className="flex-1 py-2.5 border border-[#E0D8CE] text-[#736B63] text-sm font-semibold rounded-xl hover:bg-[#EFE8DF] cursor-pointer"
              >
                {mode === "finish" ? "Skip for now" : "Cancel"}
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!canSave}
                className="flex-1 py-2.5 flex items-center justify-center gap-2 bg-[#C85A2B] hover:bg-[#b04d23] text-white text-sm font-semibold rounded-xl disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                {saving ? "Saving..." : "Save review"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
