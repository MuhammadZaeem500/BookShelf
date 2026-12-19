"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { preload } from "react-dom";
import { coverSrc } from "@/lib/covers";
import Image from "next/image";
import { fetchApi } from "@/lib/api";
import { DynamicContinueReadingProps } from "@/types";
// Only shown after the book is finished, so it is not part of the first load
const ReviewModal = dynamic(() => import("@/components/library/ReviewModal"), { ssr: false });
import { useToast } from "@/components/ui/Toast";

// Books with no page count: pages above this need the reader's confirmation
const UNKNOWN_TOTAL_CHECK_PAGES = 2000;
// A single save that moves more pages than this needs confirmation
const LARGE_JUMP_PAGES = 500;

export default function ContinueReadingCard({
  bookId,
  title,
  author,
  description,
  currentPage = 0,
  totalPages,
  coverImage,
  onProgressUpdated,
}: DynamicContinueReadingProps) {
  const toast = useToast();
  // Hero covers are the largest image on the page, so they keep the large size
  const heroSrc = coverSrc(coverImage, "L");
  // Start the download now, not when the <img> is painted
  if (heroSrc) preload(heroSrc, { as: "image", fetchPriority: "high" });
  const [pages, setPages] = useState(currentPage);
  const [isUpdating, setIsUpdating] = useState(false);
  const [showInput, setShowInput] = useState(false);
  const [inputVal, setInputVal] = useState(String(currentPage));
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);
  const [isCompleted, setIsCompleted] = useState(false);
  const [showCompletionMessage, setShowCompletionMessage] = useState(false);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [pageError, setPageError] = useState<string | null>(null);

  // Finished: celebrate briefly, then ask for a rating + review.
  // The dashboard refresh is deferred until the modal closes, otherwise the
  // parent would unmount this card (and the modal) as soon as the book moves
  // out of "currently reading".
  const startFinishFlow = () => {
    setShowInput(false);
    setShowCompletionMessage(true);
    setTimeout(() => {
      setShowCompletionMessage(false);
      setShowReviewModal(true);
    }, 1800);
  };

  const finishAndRefresh = () => {
    setShowReviewModal(false);
    setIsCompleted(true);
    if (onProgressUpdated) onProgressUpdated();
  };

  // Some books have no page count: show the page only, never an invented total
  const knownTotal: number | null =
    typeof totalPages === "number" && totalPages > 0 ? totalPages : null;
  const pageCap = knownTotal ?? Infinity;
  // Rows saved before the page cap existed may exceed the book's length
  const safeCurrent = Math.min(pageCap, Math.max(0, pages ?? 0));
  const percentage = knownTotal
    ? Math.min(100, Math.round((safeCurrent / knownTotal) * 100))
    : 0;

  // Pages left in the book; the quick "+10" button never goes past this
  const pagesLeft = Math.max(0, pageCap - safeCurrent);
  const quickStep = Math.min(10, pagesLeft);

  // Manual page entry: reject anything outside 0..total instead of silently
  // changing what the user typed.
  const handleSavePage = () => {
    const raw = inputVal.trim();
    const value = Number(raw);

    if (raw === "" || !Number.isInteger(value) || value < 0) {
      setPageError("Enter a whole page number, 0 or more.");
      return;
    }
    if (value > pageCap) {
      setPageError(
        `This book has only ${pageCap.toLocaleString()} pages. Enter ${pageCap.toLocaleString()} or less.`,
      );
      return;
    }
    void handleUpdatePages(value);
  };

  const handleUpdatePages = async (newPages: number) => {
    if (!bookId) return;
    const clampedPages = Math.min(pageCap, Math.max(0, newPages));
    const isBookComplete = knownTotal !== null && clampedPages >= knownTotal;

    try {
      setIsUpdating(true);
      setPageError(null);
      await fetchApi(`/users/me/books/${bookId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: isBookComplete ? "READ" : "READING",
          pagesRead: clampedPages,
        }),
      });
      setPages(clampedPages);
      setInputVal(String(clampedPages));
      setShowInput(false);

      if (isBookComplete) {
        startFinishFlow();
      } else if (onProgressUpdated) {
        onProgressUpdated();
      }
    } catch (err: any) {
      console.error("Failed to update progress:", err);
      setPageError(err?.message || "Could not update your progress.");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleMarkAsRead = async () => {
    if (!bookId) return;

    try {
      setIsUpdating(true);
      await fetchApi(`/users/me/books/${bookId}/status`, {
        method: "PATCH",
        body: JSON.stringify({
          status: "READ",
          ...(knownTotal !== null ? { pagesRead: knownTotal } : {}),
        }),
      });
      if (knownTotal !== null) setPages(knownTotal);
      startFinishFlow();
    } catch (err) {
      console.error("Failed to mark book as read:", err);
      toast.error("Couldn't mark the book as read", {
        description: "Please try again.",
      });
    } finally {
      setIsUpdating(false);
    }
  };

  if (isCompleted) {
    return null;
  }

  return (
    <>
      <div className="w-full min-w-0 max-w-4xl overflow-hidden font-sans">
        <div className="liquid-glass relative overflow-hidden rounded-2xl bg-linear-to-r from-subtle via-canvas to-subtle p-5 text-ink shadow-xl sm:p-6">
          <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center">
            <div
              className={`relative mx-auto h-64 w-44 shrink-0 overflow-hidden rounded-xl border border-white/10 shadow-2xl sm:mx-0 sm:h-80 sm:w-52 ${
                coverImage
                  ? "bg-subtle"
                  : "bg-subtle p-3 flex flex-col justify-between"
              }`}
            >
              {heroSrc ? (
                <Image
                  src={heroSrc}
                  alt={title}
                  fill
                  unoptimized
                  // The hero cover is the page's largest element: fetch it first
                  priority
                  fetchPriority="high"
                  className="object-cover"
                  sizes="(max-width: 768px) 176px, 208px"
                />
              ) : (
                <>
                  <span className="text-[13px] tracking-widest uppercase font-semibold text-muted">
                    BOOKSHELF
                  </span>
                  <div>
                    <h4 className="text-sm font-serif font-bold text-ink leading-tight">
                      {title}
                    </h4>
                    <p className="text-[13px] text-ink-soft mt-0.5">{author}</p>
                  </div>
                </>
              )}
            </div>

            <div className="flex min-w-0 flex-1 flex-col justify-between w-full space-y-4 overflow-hidden">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="min-w-0 whitespace-nowrap text-[11px] font-bold tracking-wider uppercase text-accent sm:text-xs sm:tracking-widest">
                    CURRENTLY READING
                  </span>
                  {bookId && (
                    <button
                      onClick={() => {
                      setShowInput(!showInput);
                      setPageError(null);
                      setInputVal(String(safeCurrent));
                    }}
                      className="min-h-10 shrink-0 cursor-pointer whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-semibold text-accent transition-colors hover:bg-surface/10"
                    >
                      {showInput ? "Cancel" : "Update Progress"}
                    </button>
                  )}
                </div>

                <h1 className="mt-1 line-clamp-3 break-words font-serif text-2xl font-semibold tracking-tight text-ink md:text-3xl">
                  {title || "Untitled Book"}
                </h1>
                <p className="text-sm text-ink-soft font-medium mt-1 break-words">
                  {author || "Unknown Author"}
                </p>
                <p className="text-sm text-ink-soft mt-2 line-clamp-2 break-words">
                  {description || "Keep up your reading momentum!"}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex min-w-0 items-center justify-between gap-3 text-xs font-medium">
                  <span className="min-w-0 break-words text-ink-soft">
                    {knownTotal !== null
                      ? `Page ${safeCurrent.toLocaleString()} of ${knownTotal.toLocaleString()} · ${percentage}%`
                      : `Page ${safeCurrent.toLocaleString()} · page count unknown`}
                  </span>
                </div>

                <div
                  role="progressbar"
                  aria-label="Reading progress"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={percentage}
                  className="h-1.5 w-full overflow-hidden rounded-full bg-surface/15"
                >
                  <div
                    className="h-full rounded-full bg-accent transition-all duration-300"
                    style={{ width: `${percentage}%` }}
                  />
                </div>

                {showInput ? (
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        inputMode="numeric"
                        min={0}
                        max={knownTotal ?? undefined}
                        step={1}
                        value={inputVal}
                        onChange={(e) => {
                          setInputVal(e.target.value);
                          setPageError(null);
                        }}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") handleSavePage();
                        }}
                        aria-invalid={pageError ? true : undefined}
                        className={`w-24 px-3 py-1.5 bg-surface border rounded-xl text-xs text-ink focus:outline-none focus:ring-1 focus:ring-accent-secondary ${
                          pageError ? "border-red-400" : "border-white/20"
                        }`}
                        placeholder="Page #"
                      />
                      <span className="text-xs text-ink-soft">
                        {knownTotal !== null
                          ? `of ${knownTotal.toLocaleString()}`
                          : null}
                      </span>
                      <button
                        disabled={isUpdating}
                        onClick={handleSavePage}
                        className="px-4 py-1.5 bg-accent text-on-accent text-xs font-semibold rounded-xl hover:opacity-90 disabled:opacity-50 cursor-pointer"
                      >
                        {isUpdating ? "Saving..." : "Save Page"}
                      </button>
                    </div>
                  </div>
                ) : null}
                {pageError && (
                  <p className="text-xs text-red-300 pt-1" role="alert">
                    {pageError}
                  </p>
                )}
              </div>

              {/* Equal-height pills on phones; text never wraps inside a pill */}
              <div className="flex flex-wrap items-center gap-2.5 pt-2">
                {bookId && !showInput && quickStep > 0 && (
                  <button
                    onClick={() => handleUpdatePages(safeCurrent + quickStep)}
                    disabled={isUpdating}
                    className="min-h-10 min-w-0 max-w-full flex-1 whitespace-nowrap rounded-full border border-line bg-surface/70 px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-subtle flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 sm:text-sm"
                  >
                    {quickStep < 10
                      ? `Read last ${quickStep} ${quickStep === 1 ? "Page" : "Pages"} →`
                      : "Read +10 Pages →"}
                  </button>
                )}

                {percentage >= 80 && bookId && !showInput && (
                  <button
                    onClick={handleMarkAsRead}
                    disabled={isUpdating}
                    className="min-h-10 flex-1 whitespace-nowrap rounded-full border border-accent-secondary/50 bg-accent-secondary/20 px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-accent-secondary/40 cursor-pointer disabled:opacity-50 sm:flex-none sm:px-6 sm:text-sm"
                  >
                    ✓ Mark as Read
                  </button>
                )}

                <button
                  onClick={() => setIsDetailsOpen(true)}
                  className="min-h-10 flex-1 whitespace-nowrap rounded-full border border-line bg-surface/70 px-3.5 py-2 text-xs font-medium text-ink transition-colors hover:bg-subtle cursor-pointer sm:flex-none sm:px-6 sm:text-sm"
                >
                  Details
                </button>
              </div>
            </div>
          </div>

          {showCompletionMessage && (
            <div className="absolute inset-0 rounded-3xl bg-scrim/50 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-300">
              <div className="text-center space-y-3">
                <div className="text-5xl">🎉</div>
                <h2 className="text-2xl font-serif font-bold text-ink">
                  Congratulations!
                </h2>
                <p className="text-sm text-ink-soft font-medium">
                  You've finished reading<br/>
                  <span className="text-lg font-bold">{title}</span>
                </p>
                <p className="text-xs text-ink-soft pt-2">
                  Let&apos;s rate it...
                </p>
              </div>
            </div>
          )}
        </div>
      </div>

      {showReviewModal && bookId && (
        <ReviewModal
          bookId={bookId}
          title={title}
          author={author}
          coverUrl={coverImage}
          mode="finish"
          onClose={finishAndRefresh}
          onSaved={finishAndRefresh}
        />
      )}

      {isDetailsOpen && (
        <div
          className="sheet-backdrop fixed inset-0 z-50 flex items-end justify-center bg-scrim/40 backdrop-blur-xs sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="book-details-title"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setIsDetailsOpen(false);
          }}
        >
          <div className="liquid-glass sheet-panel max-h-[90dvh] w-full max-w-lg space-y-5 overflow-y-auto rounded-b-none rounded-t-2xl border border-line bg-surface p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-ink shadow-2xl sm:rounded-2xl sm:p-6">
            <div className="flex items-center justify-between gap-3 border-b border-line pb-4">
              <h3
                id="book-details-title"
                className="font-serif text-xl font-semibold tracking-tight md:text-2xl"
              >
                Book Details
              </h3>
              <button
                type="button"
                onClick={() => setIsDetailsOpen(false)}
                aria-label="Close"
                className="btn btn-ghost shrink-0"
              >
                ✕
              </button>
            </div>

            <div className="space-y-1.5">
              <h4 className="font-serif text-lg font-medium leading-snug">
                {title || "Untitled Book"}
              </h4>
              <p className="text-sm text-ink-soft">
                By {author || "Unknown Author"}
              </p>
              <p className="meta">
                {knownTotal !== null
                  ? `Page ${safeCurrent} of ${knownTotal} · ${percentage}%`
                  : `Page ${safeCurrent} · page count unknown`}
              </p>
            </div>

            <div className="space-y-1.5">
              <h5 className="meta">Description</h5>
              <p className="max-h-48 overflow-y-auto rounded-xl bg-subtle p-4 text-sm leading-relaxed text-ink-soft">
                {description || "No description provided for this book."}
              </p>
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setIsDetailsOpen(false)}
                className="btn btn-primary"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
