"use client";

import React, { useState } from "react";
import Image from "next/image";
import { fetchApi } from "@/src/app/lib/api";
import { DynamicContinueReadingProps } from "@/src/types";
import ReviewModal from "@/src/components/library/ReviewModal";

export default function ContinueReadingCard({
  bookId,
  title,
  author,
  description,
  currentPage = 0,
  totalPages = 100,
  coverImage,
  onProgressUpdated,
}: DynamicContinueReadingProps) {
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

  const safeTotal = Math.max(1, totalPages ?? 100);
  // Rows saved before the page cap existed may exceed the book's length
  const safeCurrent = Math.min(safeTotal, Math.max(0, pages ?? 0));
  const percentage = Math.min(100, Math.round((safeCurrent / safeTotal) * 100));

  // Pages left in the book; the quick "+10" button never goes past this
  const pagesLeft = Math.max(0, safeTotal - safeCurrent);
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
    if (value > safeTotal) {
      setPageError(
        `This book has only ${safeTotal.toLocaleString()} pages. Enter ${safeTotal.toLocaleString()} or less.`,
      );
      return;
    }
    handleUpdatePages(value);
  };

  const handleUpdatePages = async (newPages: number) => {
    if (!bookId) return;
    const clampedPages = Math.min(safeTotal, Math.max(0, newPages));
    const isBookComplete = clampedPages >= safeTotal;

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
          pagesRead: safeTotal,
        }),
      });
      setPages(safeTotal);
      startFinishFlow();
    } catch (err) {
      console.error("Failed to mark book as read:", err);
      alert("Failed to mark book as read. Please try again.");
    } finally {
      setIsUpdating(false);
    }
  };

  if (isCompleted) {
    return null;
  }

  return (
    <>
      <div className="w-full max-w-4xl font-sans">
        <div className="relative overflow-hidden rounded-3xl bg-linear-to-r from-[#2A160A] via-[#3B1F0E] to-[#4D2710] p-6 text-[#E6D7CB] shadow-xl">
          <div className="flex flex-col sm:flex-row gap-6 items-start sm:items-center">
            <div
              className={`relative shrink-0 w-44 sm:w-52 h-64 sm:h-80 rounded-xl overflow-hidden shadow-2xl border border-white/10 ${
                coverImage
                  ? "bg-black/20"
                  : "bg-white/10 p-3 flex flex-col justify-between"
              }`}
            >
              {coverImage ? (
                <Image
                  src={coverImage}
                  alt={title}
                  fill
                  unoptimized
                  className="object-cover"
                  sizes="(max-width: 768px) 176px, 208px"
                />
              ) : (
                <>
                  <span className="text-[10px] tracking-widest uppercase font-semibold text-white/60">
                    BOOKSHELF
                  </span>
                  <div>
                    <h4 className="text-sm font-serif font-bold text-white leading-tight">
                      {title}
                    </h4>
                    <p className="text-[10px] text-white/70 mt-0.5">{author}</p>
                  </div>
                </>
              )}
            </div>

            <div className="flex-1 flex flex-col justify-between w-full space-y-4">
              <div>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold tracking-widest uppercase text-[#C86D31]">
                    CURRENTLY READING
                  </span>
                  {bookId && (
                    <button
                      onClick={() => {
                      setShowInput(!showInput);
                      setPageError(null);
                      setInputVal(String(safeCurrent));
                    }}
                      className="text-xs font-medium text-[#E0A86A] hover:underline cursor-pointer"
                    >
                      {showInput ? "Cancel" : "Update Page"}
                    </button>
                  )}
                </div>

                <h1 className="text-3xl font-serif font-bold text-white mt-1">
                  {title || "Untitled Book"}
                </h1>
                <p className="text-sm text-[#B89F8D] font-medium mt-1">
                  {author || "Unknown Author"}
                </p>
                <p className="text-sm text-[#8C7463] mt-2 line-clamp-2">
                  {description || "Keep up your reading momentum!"}
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-[#8C7463]">
                    Page {safeCurrent.toLocaleString()} of {safeTotal.toLocaleString()}
                  </span>
                  <span className="text-sm font-bold text-[#E0A86A]">
                    {percentage}%
                  </span>
                </div>

                <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full bg-linear-to-r from-[#D4823A] to-[#E0A86A] transition-all duration-300 rounded-full"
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
                        max={safeTotal}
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
                        className={`w-24 px-3 py-1.5 bg-black/30 border rounded-xl text-xs text-white focus:outline-none focus:ring-1 focus:ring-[#E0A86A] ${
                          pageError ? "border-red-400" : "border-white/20"
                        }`}
                        placeholder="Page #"
                      />
                      <span className="text-xs text-[#8C7463]">
                        of {safeTotal.toLocaleString()}
                      </span>
                      <button
                        disabled={isUpdating}
                        onClick={handleSavePage}
                        className="px-4 py-1.5 bg-[#C86D31] text-white text-xs font-semibold rounded-xl hover:opacity-90 disabled:opacity-50 cursor-pointer"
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

              <div className="flex items-center gap-3 pt-2 flex-wrap">
                {bookId && !showInput && quickStep > 0 && (
                  <button
                    onClick={() => handleUpdatePages(safeCurrent + quickStep)}
                    disabled={isUpdating}
                    className="flex-1 min-w-max py-2.5 px-5 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-white text-sm font-medium transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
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
                    className="py-2.5 px-6 rounded-full border border-[#D4823A]/50 bg-[#D4823A]/20 hover:bg-[#D4823A]/40 text-[#E0A86A] text-sm font-medium transition-colors cursor-pointer disabled:opacity-50"
                  >
                    ✓ Mark as Read
                  </button>
                )}

                <button
                  onClick={() => setIsDetailsOpen(true)}
                  className="py-2.5 px-6 rounded-full border border-white/20 bg-white/5 hover:bg-white/10 text-white text-sm font-medium transition-colors cursor-pointer"
                >
                  Details
                </button>
              </div>
            </div>
          </div>

          {showCompletionMessage && (
            <div className="absolute inset-0 rounded-3xl bg-black/60 backdrop-blur-sm flex items-center justify-center animate-in fade-in duration-300">
              <div className="text-center space-y-3">
                <div className="text-5xl">🎉</div>
                <h2 className="text-2xl font-serif font-bold text-white">
                  Congratulations!
                </h2>
                <p className="text-sm text-[#E0A86A] font-medium">
                  You've finished reading<br/>
                  <span className="text-lg font-bold">{title}</span>
                </p>
                <p className="text-xs text-white/70 pt-2">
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
        <div className="fixed inset-0 bg-black/70 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-6 text-gray-900 shadow-2xl relative animate-in fade-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between border-b border-gray-100 pb-4">
              <h3 className="font-serif font-bold text-2xl text-[#1A1817]">
                Book Details
              </h3>
              <button
                onClick={() => setIsDetailsOpen(false)}
                className="text-gray-400 hover:text-gray-600 font-bold text-lg cursor-pointer p-1"
              >
                ✕
              </button>
            </div>

            <div className="space-y-2">
              <h4 className="font-serif font-bold text-lg text-[#1A1817]">
                {title || "Untitled Book"}
              </h4>
              <p className="text-xs text-gray-500 font-medium">By {author || "Unknown Author"}</p>
              <p className="text-xs text-[#C86D31] font-semibold">
                Current Progress: Page {safeCurrent} of {safeTotal} ({percentage}%)
              </p>
            </div>

            <div className="space-y-1">
              <h5 className="text-xs font-bold uppercase tracking-wider text-gray-400">
                Description
              </h5>
              <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-2xl max-h-48 overflow-y-auto">
                {description || "No description provided for this book."}
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setIsDetailsOpen(false)}
                className="px-5 py-2.5 bg-[#C86D31] text-white text-sm font-semibold rounded-xl hover:opacity-90 transition-colors cursor-pointer"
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
