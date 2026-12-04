"use client";

import { useEffect, useState } from "react";
import { ChevronRight } from "lucide-react";
import { PopularAuthorsCardProps, AuthorItem } from "@/src/types";
import { fetchApi } from "@/src/app/lib/api";
import AuthorBooksModal from "@/src/components/home/AuthorBooksModal";
import { DiaryGroupItem } from "@/src/types";

const AVATAR_COLORS = [
  "#2C3E50", "#7B3F00", "#1B4F72", "#4A235A", "#145A32", "#78281F",
];

export default function PopularAuthorsCard({
  onSelectAuthor,
}: PopularAuthorsCardProps) {
  const [authors, setAuthors] = useState<AuthorItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAuthor, setSelectedAuthor] = useState<AuthorItem | null>(null);

  useEffect(() => {  
    const load = async () => {
      try {
        const [diary, wantToRead, favorites, shelf] = await Promise.all([
          fetchApi<DiaryGroupItem[]>("/users/me/diary").catch(() => []),
          fetchApi<{ books?: Array<{ id: string; author?: string | null }> }>(
            "/books/want-to-read?limit=100",
          ).catch(() => null),
          fetchApi<Array<{ id: string; author?: string | null }>>(
            "/users/me/favorites",
          ).catch(() => []),
          fetchApi<Array<{ book?: { id?: string; author?: string | null } }>>(
            "/books",
          ).catch(() => []),
        ]);

        const authorMap = new Map<string, { name: string; count: number }>();
        const seenBooks = new Set<string>();
        const addAuthor = (author?: string | null, bookId?: string) => {
          const name = author?.trim();
          if (!name || name.toLowerCase() === "unknown author") return;
          const key = name.toLocaleLowerCase();
          if (bookId && seenBooks.has(bookId)) return;
          if (bookId) seenBooks.add(bookId);
          const current = authorMap.get(key);
          authorMap.set(key, { name: current?.name ?? name, count: (current?.count ?? 0) + 1 });
        };

        // The bookshelf endpoint includes read and currently-reading books;
        // the diary and wishlist add finished and intended reads as well.
        (Array.isArray(shelf) ? shelf : []).forEach((item) =>
          addAuthor(item.book?.author, item.book?.id),
        );
        (Array.isArray(diary) ? diary : []).forEach((group) =>
          group.books?.forEach((book) => addAuthor(book.author, book.bookId || book.id)),
        );
        (wantToRead?.books ?? []).forEach((book) => addAuthor(book.author, book.id));
        (Array.isArray(favorites) ? favorites : []).forEach((book) =>
          addAuthor(book.author, book.id),
        );

        if (authorMap.size === 0) {
          const catalog = await fetchApi<
            { data?: Array<{ author?: string | null }> } | Array<{ author?: string | null }>
          >("/books/search?limit=100&page=1", { suppressError: true });
          const catalogBooks = Array.isArray(catalog) ? catalog : catalog?.data ?? [];
          const names = [...new Set(
            catalogBooks
              .map((book) => book.author?.trim())
              .filter(
                (name): name is string =>
                  typeof name === "string" &&
                  name.length > 0 &&
                  name.toLowerCase() !== "unknown author",
              ),
          )];
          // Fisher–Yates keeps the fallback random without sorting by a random comparator.
          for (let i = names.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [names[i], names[j]] = [names[j], names[i]];
          }
          names.slice(0, 5).forEach((name) => authorMap.set(name.toLocaleLowerCase(), { name, count: 1 }));
        }

        setAuthors(
          [...authorMap.values()]
            .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
            .slice(0, 5)
            .map(({ name, count }, idx) => ({
              name,
              booksCount: count,
              initials: name.split(/\s+/).map((word) => word[0]).join("").toUpperCase().slice(0, 2),
              bg: AVATAR_COLORS[idx % AVATAR_COLORS.length],
            })),
        );
      } catch {
        setAuthors([]);
      } finally {
        setLoading(false);
      }
    };
    void load();
  }, []);

  const handleAuthorClick = (author: AuthorItem) => {
    setSelectedAuthor(author);
    onSelectAuthor?.(author);
  };

  const handleCloseModal = () => {
    setSelectedAuthor(null);
  };

  return (
    <>
      <div className="rounded-2xl border border-line bg-surface p-5">
        <h3 className="mb-4 text-base sm:text-lg font-semibold tracking-tight text-ink">
          Popular Authors
        </h3>

        {loading ? (
          <div className="space-y-3" aria-busy="true" aria-label="Loading authors">
            {[0, 1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3 p-3">
                <div className="skeleton h-10 w-10 shrink-0 rounded-full" />
                <div className="flex-1 min-w-0 space-y-2">
                  <div className="skeleton h-4 w-2/3" />
                  <div className="skeleton h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        ) : authors.length > 0 ? (
          <div className="space-y-1">
            {authors.map((author) => (
              <button
                type="button"
                key={author.name}
                className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-xl p-3 text-left transition-colors hover:bg-[#EFE8DF] dark:hover:bg-[#2E2926] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C85A2B]"
                onClick={() => handleAuthorClick(author)}
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold text-white"
                  style={{ backgroundColor: author.bg }}
                >
                  {author.initials}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold text-sm sm:text-base text-ink" title={author.name}>
                    {author.name}
                  </p>
                  <p className="text-xs sm:text-sm text-ink-soft">
                    {author.booksCount} book{author.booksCount !== 1 ? "s" : ""}
                  </p>
                </div>
                <ChevronRight className="h-5 w-5 shrink-0 text-accent" />
              </button>
            ))}
          </div>
        ) : (
          <div className="py-8 text-center text-sm text-muted">
            No popular authors found
          </div>
        )}
      </div>

      <AuthorBooksModal
        isOpen={selectedAuthor !== null}
        onClose={handleCloseModal}
        author={selectedAuthor}
      />
    </>
  );
}
