"use client";

import { useState } from "react";
import { BookOpen, Check, Loader2, Plus } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import { notifyLibraryUpdated } from "@/src/app/lib/events";
import { toBookRef } from "@/src/app/lib/bookRef";
import { BookSuggestion } from "@/src/types";
import AddToLibraryModal from "@/src/components/library/AddToLibraryModal";

type ShelfStatus = BookSuggestion["userStatus"];

// "Start reading" puts the book in Continue Reading; "Add as read" opens the
// modal for books the reader finished earlier (date, rating, review).
export default function BookActions({ book }: { book: BookSuggestion }) {
  const [status, setStatus] = useState<ShelfStatus>(book.userStatus);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);

  const handleStartReading = async () => {
    if (busy) return;
    try {
      setBusy(true);
      setError(null);
      await fetchApi("/books/add", {
        method: "POST",
        body: JSON.stringify({ ...toBookRef(book), status: "READING" }),
      });
      setStatus("READING");
      notifyLibraryUpdated();
    } catch (err: any) {
      setError(err?.message || "Could not start this book.");
    } finally {
      setBusy(false);
    }
  };

  const handleAdded = () => {
    setShowModal(false);
    setStatus("READ");
  };

  if (status === "READ") {
    return (
      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#2F7D4F]">
        <Check className="w-3.5 h-3.5" />
        In your library
      </span>
    );
  }

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {status === "READING" ? (
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C85A2B]">
            <BookOpen className="w-3.5 h-3.5" />
            Reading now
          </span>
        ) : (
          <button
            type="button"
            onClick={handleStartReading}
            disabled={busy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#C85A2B] hover:bg-[#b04d23] text-white text-[11px] font-semibold disabled:opacity-60 cursor-pointer"
          >
            {busy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <BookOpen className="w-3.5 h-3.5" />
            )}
            Start reading
          </button>
        )}

        <button
          type="button"
          onClick={() => setShowModal(true)}
          disabled={busy}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[#E0D8CE] bg-white hover:bg-[#EFE8DF] text-[#524B45] text-[11px] font-semibold disabled:opacity-60 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          Add as read
        </button>
      </div>

      {error && <p className="text-[11px] text-red-600">{error}</p>}

      {showModal && (
        <AddToLibraryModal
          book={book}
          onClose={() => setShowModal(false)}
          onAdded={handleAdded}
        />
      )}
    </div>
  );
}
