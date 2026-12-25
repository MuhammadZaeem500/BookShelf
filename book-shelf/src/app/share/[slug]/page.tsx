"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import BookCover from "@/components/ui/BookCover";
import { fetchApi } from "@/lib/api";

type SharedCard = {
  note?: string | null;
  reader?: string | { name?: string | null } | null;
  book: {
    title: string;
    author: string;
    coverImage?: string | null;
  };
};

export default function SharedFavoritePage() {
  const { slug } = useParams<{ slug: string }>();
  const [card, setCard] = useState<SharedCard | null>(null);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchApi<SharedCard>(`/share-cards/${slug}`, { skipAuth: true })
      .then(setCard)
      .catch(() => setError(true));
  }, [slug]);

  if (error) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6 text-ink">
        This share card is unavailable.
      </main>
    );
  }

  if (!card) {
    return (
      <main className="flex min-h-screen items-center justify-center p-6 text-ink">
        Loading share card…
      </main>
    );
  }

  const readerName =
    typeof card.reader === "string" ? card.reader : card.reader?.name ?? "A BookShelf reader";

  return (
    <main className="flex min-h-screen items-center justify-center bg-canvas p-6">
      <article className="w-full max-w-md rounded-3xl border border-line bg-white p-6 shadow-xl dark:bg-surface">
        <p className="text-xs font-semibold uppercase tracking-wide text-accent">
          Favorite on BookShelf
        </p>
        <div className="mt-5 flex gap-4">
          <BookCover
            title={card.book.title}
            author={card.book.author}
            src={card.book.coverImage}
            className="w-28 shrink-0"
          />
          <div>
            <h1 className="font-serif text-2xl font-bold text-ink">
              {card.book.title}
            </h1>
            <p className="text-ink-soft">{card.book.author}</p>
          </div>
        </div>
        {card.note && (
          <p className="mt-6 border-t border-line pt-4 text-ink-soft">
            “{card.note}”
          </p>
        )}
        <p className="mt-6 text-xs text-ink-soft">Shared by {readerName}</p>
      </article>
    </main>
  );
}
