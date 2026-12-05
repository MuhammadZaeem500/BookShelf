"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Loader2, Plus } from "lucide-react";
import { fetchApi } from "@/src/app/lib/api";
import { RecommendedBook } from "@/src/types";
import BookCover from "@/src/components/ui/BookCover";

type SaveState = "idle" | "saving" | "saved";

// One suggestion on the Recommended page: cover, details, and a button that
// saves the book to the reader's Want to Read list.
export default function RecommendedRow({ book }: { book: RecommendedBook }) {
  const [state, setState] = useState<SaveState>("idle");
  const [error, setError] = useState<string | null>(null);

  const cover = book.coverImage || book.coverUrl || null;

  const save = async () => {
    if (state !== "idle") return;
    try {
      setState("saving");
      setError(null);
      await fetchApi("/books/add", {
        method: "POST",
        body: JSON.stringify({ bookId: book.id, status: "WANT_TO_READ" }),
      });
      setState("saved");
    } catch (err: any) {
      setError(err?.message || "Could not save this book. Please try again.");
      setState("idle");
    }
  };

  return (
    <div className="liquid-glass flex min-w-0 gap-4 rounded-2xl border border-line bg-surface p-4 shadow-sm">
      <BookCover
        title={book.title}
        author={book.author}
        src={cover}
        className="w-20 sm:w-24"
      />

      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="line-clamp-2 font-serif text-base font-medium leading-snug text-ink">
            {book.title}
          </h3>
          <p className="line-clamp-1 text-sm text-ink-soft">{book.author}</p>
          {book.genre && (
            <span className="pill pill-neutral mt-1 min-w-0 max-w-full whitespace-normal break-words">
              {book.genre}
            </span>
          )}
        </div>

        <div className="mt-auto space-y-1.5">
          {state === "saved" ? (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="pill pill-want">
                <Check className="h-3.5 w-3.5" />
                Saved to Want to Read
              </span>
              <Link
                href="/want-to-read"
                className="text-sm font-semibold text-accent hover:underline"
              >
                View list →
              </Link>
            </div>
          ) : (
            <button
              type="button"
              onClick={save}
              disabled={state === "saving"}
              className="btn btn-primary btn-sm"
            >
              {state === "saving" ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Plus className="h-3.5 w-3.5" />
              )}
              Want to Read
            </button>
          )}
          {error && (
            <p className="text-xs text-danger" role="alert">
              {error}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
