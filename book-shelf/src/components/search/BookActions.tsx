"use client";

import { useEffect, useRef, useState } from "react";
import {
  BookOpen,
  Check,
  ChevronDown,
  Loader2,
  Plus,
  Trash2,
} from "lucide-react";
import { fetchApi } from "@/lib/api";
import { notifyLibraryUpdated } from "@/lib/events";
import { toBookRef } from "@/lib/bookRef";
import { BookSuggestion } from "@/types";
import dynamic from "next/dynamic";
// Opened on demand only; every search result renders this component
const AddToLibraryModal = dynamic(() => import("@/components/library/AddToLibraryModal"), { ssr: false });
import { useToast } from "@/components/ui/Toast";

type ShelfStatus = BookSuggestion["userStatus"];

// "Start reading" puts the book in Continue Reading; "Add as read" opens the
// modal for books the reader finished earlier (date, rating, review).
export default function BookActions({ book }: { book: BookSuggestion }) {
  const toast = useToast();
  const [status, setStatus] = useState<ShelfStatus>(book.userStatus);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // Removing deletes the reader's rating and review too, so it takes two taps
  const [confirmRemove, setConfirmRemove] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) setConfirmRemove(false);
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: MouseEvent) => {
      if (!menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const handleRemove = async () => {
    if (busy || !book.id) return;
    setMenuOpen(false);
    try {
      setBusy(true);
      setError(null);
      await fetchApi(`/books/${book.id}`, { method: "DELETE" });
      setStatus(undefined);
      notifyLibraryUpdated();
      toast.info("Removed from your library", { description: book.title });
    } catch (err: any) {
      setError(err?.message || "Could not remove this book.");
    } finally {
      setBusy(false);
    }
  };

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
      toast.success("Added to Continue Reading", { description: book.title });
    } catch (err: any) {
      setError(err?.message || "Could not start this book.");
    } finally {
      setBusy(false);
    }
  };

  const handleAdded = () => {
    setShowModal(false);
    setStatus("READ");
    toast.success("Added to your library", {
      description: book.title,
      action: { label: "View library", href: "/library" },
    });
  };

  const shelf =
    status === "READ"
      ? { label: "In your library", tone: "pill-done", Icon: Check }
      : status === "READING"
        ? { label: "Reading now", tone: "pill-reading", Icon: BookOpen }
        : status === "WANT_TO_READ"
          ? { label: "Want to read", tone: "pill-want", Icon: Plus }
          : null;

  const menuItem =
    "flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm text-ink hover:bg-subtle";

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {shelf ? (
          <div ref={menuRef} className="relative">
            <button
              type="button"
              onClick={() => setMenuOpen((open) => !open)}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              disabled={busy}
              className={`pill ${shelf.tone} min-h-10 cursor-pointer pr-2 transition-opacity hover:opacity-80 disabled:opacity-60`}
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <shelf.Icon className="h-3.5 w-3.5" />
              )}
              {shelf.label}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${
                  menuOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="liquid-glass absolute left-0 top-full z-30 mt-1.5 w-max max-w-[calc(100vw-1.5rem)] rounded-xl border border-line bg-surface p-1.5 shadow-lg"
              >
                {status !== "READ" && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      setShowModal(true);
                    }}
                    className={menuItem}
                  >
                    <Check className="h-4 w-4 text-done" />
                    Mark as read
                  </button>
                )}
                {status === "WANT_TO_READ" && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => {
                      setMenuOpen(false);
                      void handleStartReading();
                    }}
                    className={menuItem}
                  >
                    <BookOpen className="h-4 w-4 text-reading" />
                    Start reading
                  </button>
                )}
                {book.id && (
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() =>
                      confirmRemove ? handleRemove() : setConfirmRemove(true)
                    }
                    className="flex min-h-10 w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 text-left text-sm text-danger hover:bg-danger-soft"
                  >
                    <Trash2 className="h-4 w-4 shrink-0" />
                    {confirmRemove
                      ? "Tap again to remove"
                      : "Remove from library"}
                  </button>
                )}
                {confirmRemove && (
                  <p className="px-3 pb-1.5 pt-0.5 text-xs text-muted">
                    This also deletes your rating and review.
                  </p>
                )}
              </div>
            )}
          </div>
        ) : (
          <>
            <button
              type="button"
              onClick={handleStartReading}
              disabled={busy}
              className="btn btn-primary btn-sm"
            >
              {busy ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <BookOpen className="h-3.5 w-3.5" />
              )}
              Start reading
            </button>
            <button
              type="button"
              onClick={() => setShowModal(true)}
              disabled={busy}
              className="btn btn-secondary btn-sm"
            >
              <Plus className="h-3.5 w-3.5" />
              Add as read
            </button>
          </>
        )}
      </div>

      {error && (
        <p className="text-xs text-danger" role="alert">
          {error}
        </p>
      )}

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
