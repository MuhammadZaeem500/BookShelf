"use client";

import { useState } from "react";
import { AddBookModalProps } from "@/types";

export default function AddBookModal({
  isOpen,
  onClose,
  onBookAdded,
}: AddBookModalProps) {
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [genre, setGenre] = useState("Self-Help");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!title || !author) {
      setError("Title and author are required.");
      return;
    }

    setIsSubmitting(true);
    setError(null);

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:3000/books/add", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          author,
          genre,
          status: "WANT_TO_READ",
        }),
      });

      if (res.status === 401) {
        localStorage.removeItem("token");
        window.location.href = "/login";
        return;
      }

      if (!res.ok) {
        throw new Error("Failed to add book to reading list.");
      }

      // Reset form state & notify parent
      setTitle("");
      setAuthor("");
      onBookAdded();
      onClose();
    } catch (err: any) {
      setError(err.message || "Something went wrong.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/40 backdrop-blur-xs p-4">
      <div className="liquid-glass bg-surface border border-line rounded-3xl p-4 sm:p-6 w-full max-w-[calc(100vw-2rem)] sm:max-w-md max-h-[85dvh] overflow-y-auto space-y-5 shadow-xl">
        <div className="flex items-center justify-between border-b border-line pb-3">
          <h2 className="font-serif font-bold text-xl text-ink">
            Add Book to Want to Read
          </h2>
          <button
            onClick={onClose}
            className="text-ink-soft hover:text-ink font-semibold text-sm"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="p-3 text-xs bg-danger-soft text-danger rounded-xl border border-danger/30">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1">
              Book Title *
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Clear Thinking"
              className="w-full bg-surface border border-line rounded-xl px-3 py-2 text-sm text-ink focus:outline-hidden focus:border-accent"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1">
              Author *
            </label>
            <input
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="e.g. Shane Parrish"
              className="w-full bg-surface border border-line rounded-xl px-3 py-2 text-sm text-ink focus:outline-hidden focus:border-accent"
              required
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-ink-soft mb-1">
              Genre
            </label>
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="w-full bg-surface border border-line rounded-xl px-3 py-2 text-sm text-ink focus:outline-hidden focus:border-accent"
            >
              <option value="Self-Help">Self-Help</option>
              <option value="Fiction">Fiction</option>
              <option value="Sci-Fi">Sci-Fi</option>
              <option value="Biography">Biography</option>
              <option value="Technology">Technology</option>
            </select>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-line text-ink-soft rounded-xl text-xs font-semibold hover:bg-subtle transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex-1 px-4 py-2 bg-accent text-on-accent rounded-xl text-xs font-semibold hover:bg-accent-hover disabled:opacity-50 transition-colors"
            >
              {isSubmitting ? "Adding..." : "Add Book"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
