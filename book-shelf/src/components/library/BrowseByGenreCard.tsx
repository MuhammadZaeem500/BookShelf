"use client";

import React, { useEffect, useState } from "react";
import { coverSrc } from "@/lib/covers";
import { fetchApi } from "@/lib/api";
import { BrowseByGenreCardProps, Book } from "@/types";

export default function BrowseByGenreCard({
  genres: initialGenres,
  onSelectGenre,
}: BrowseByGenreCardProps) {
  const [genres, setGenres] = useState<string[]>(initialGenres || []);
  const [loading, setLoading] = useState(!initialGenres);

  // Modal & Action State
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);
  const [books, setBooks] = useState<Book[]>([]);
  const [isModalLoading, setIsModalLoading] = useState(false);
  const [addingBookId, setAddingBookId] = useState<string | null>(null);
  const [addedBookIds, setAddedBookIds] = useState<Set<string>>(new Set());

  useEffect(() => {
    if (initialGenres) return;

    const loadGenres = async () => {
      try {
        const data = await fetchApi<string[]>("/books/genres");
        setGenres(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error("Failed to load backend genres:", err);
        setGenres([]);
      } finally {
        setLoading(false);
      }
    };

    void loadGenres();
  }, [initialGenres]);

  const handleGenreClick = async (genre: string) => {
    setSelectedGenre(genre);
    setIsModalLoading(true);

    if (onSelectGenre) {
      onSelectGenre(genre);
    }

    try {
      const response = await fetchApi<any>(
        `/books/search?genre=${encodeURIComponent(genre)}`
      );
      // Handles both paginated { data: [...] } objects and direct array responses safely
      const bookList = Array.isArray(response) ? response : response?.data || [];
      setBooks(bookList);
    } catch (err) {
      console.error("Failed to fetch books for genre:", err);
      setBooks([]);
    } finally {
      setIsModalLoading(false);
    }
  };

  const handleAddToBookshelf = async (book: Book) => {
    setAddingBookId(book.id);
    try {
      await fetchApi("/books/add", {
        method: "POST",
        body: JSON.stringify({
          title: book.title,
          author: book.author,
          isbn: book.isbn,
          coverImage: book.coverImage,
          genre: book.genre || selectedGenre,
          status: "WANT_TO_READ",
        }),
      });

      setAddedBookIds((prev) => new Set(prev).add(book.id));
    } catch (err) {
      console.error("Failed to add book to bookshelf:", err);
    } finally {
      setAddingBookId(null);
    }
  };

  const closeModal = () => {
    setSelectedGenre(null);
    setBooks([]);
  };

  return (
    <>
      <div className="liquid-glass bg-surface border border-line rounded-3xl p-5 space-y-4 shadow-2xs">
        <h3 className="font-serif font-bold text-xl text-ink">
          Browse by Genre
        </h3>

        {loading ? (
          <div className="flex flex-wrap gap-2 animate-pulse">
            {[1, 2, 3, 4, 5].map((i) => (
              <div
                key={i}
                className="h-7 w-16 bg-subtle rounded-full"
              />
            ))}
          </div>
        ) : genres.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {genres.map((genre) => (
              <button
                key={genre}
                onClick={() => handleGenreClick(genre)}
                className="px-3.5 py-1.5 rounded-full border border-line bg-surface/60 text-ink-soft text-xs font-medium hover:bg-subtle hover:text-accent hover:border-accent transition-colors cursor-pointer"
              >
                {genre}
              </button>
            ))}
          </div>
        ) : (
          <p className="py-3 text-sm text-muted">No genres available yet.</p>
        )}
      </div>

      {/* Genre Books Modal */}
      {selectedGenre && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/40 backdrop-blur-xs p-4">
          <div className="liquid-glass bg-surface border border-line rounded-3xl w-full max-w-[calc(100vw-2rem)] sm:max-w-lg max-h-[85dvh] flex flex-col shadow-xl overflow-hidden">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-5 border-b border-line">
              <div>
                <h2 className="font-serif font-bold text-2xl text-ink">
                  {selectedGenre}
                </h2>
                <p className="text-xs text-muted">
                  Books categorized under {selectedGenre}
                </p>
              </div>
              <button
                onClick={closeModal}
                className="w-8 h-8 flex items-center justify-center rounded-full bg-subtle text-ink-soft hover:bg-subtle transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div className="p-5 overflow-y-auto space-y-4 flex-1">
              {isModalLoading ? (
                <div className="space-y-3 animate-pulse">
                  {[1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-16 bg-subtle rounded-2xl w-full"
                    />
                  ))}
                </div>
              ) : books.length > 0 ? (
                <div className="space-y-3">
                  {books.map((book) => {
                    const isAdded = addedBookIds.has(book.id);
                    const isAdding = addingBookId === book.id;

                    return (
                      <div
                        key={book.id}
                        className="flex items-center justify-between gap-4 p-3 bg-surface/80 border border-line rounded-2xl hover:border-accent transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          {book.coverImage ? (
                            <img
                              src={coverSrc(book.coverImage) ?? undefined}
                              loading="lazy"
                              decoding="async"
                              alt={book.title}
                              className="w-12 h-16 object-cover rounded-md shrink-0"
                            />
                          ) : (
                            <div className="w-12 h-16 bg-subtle rounded-md flex items-center justify-center text-xs text-muted font-serif font-bold shrink-0">
                              📖
                            </div>
                          )}
                          <div>
                            <h4 className="font-serif font-bold text-ink text-base">
                              {book.title}
                            </h4>
                            <p className="text-xs text-ink-soft">
                              by {book.author}
                            </p>
                          </div>
                        </div>

                        {/* Action Button */}
                        <button
                          onClick={() => handleAddToBookshelf(book)}
                          disabled={isAdded || isAdding}
                          className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                            isAdded
                              ? "bg-green-100 text-green-700 border border-green-300"
                              : "bg-accent text-on-accent hover:bg-accent-hover disabled:opacity-50"
                          }`}
                        >
                          {isAdding
                            ? "Adding..."
                            : isAdded
                            ? "✓ Saved"
                            : "+ Add to Shelf"}
                        </button>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="py-8 text-center text-muted text-sm">
                  No books found under <strong>{selectedGenre}</strong>.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
