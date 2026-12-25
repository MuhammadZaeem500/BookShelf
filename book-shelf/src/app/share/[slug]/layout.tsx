import type { Metadata } from "next";
import { cache } from "react";
import { OG_IMAGE, SITE_NAME, absoluteUrl } from "@/lib/seo";

type ShareBook = {
  title?: string | null;
  author?: string | null;
  coverImage?: string | null;
  isbn?: string | null;
  description?: string | null;
  genre?: string | null;
  pageCount?: number | null;
  averageRating?: number | null;
  rating?: number | null;
  ratingsCount?: number | null;
};

type ShareCard = {
  note?: string | null;
  reader?:
    | { name?: string | null }
    | string
    | null;
  book?: ShareBook | null;
};

const loadCard = cache(async (slug: string): Promise<ShareCard | null> => {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) return null;
  try {
    const res = await fetch(`${base}/share-cards/${encodeURIComponent(slug)}`, {
      next: { revalidate: 3600 },
    });
    return res.ok ? ((await res.json()) as ShareCard) : null;
  } catch {
    return null;
  }
});

function readerName(card: ShareCard): string | null {
  if (typeof card.reader === "string") return card.reader;
  return card.reader?.name ?? null;
}

function ogImages(book: ShareBook | null | undefined) {
  if (book?.coverImage) {
    return [
      {
        url: book.coverImage,
        alt: book.title ? `Cover of ${book.title}` : "Shared book cover",
      },
    ];
  }
  return [OG_IMAGE];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const card = await loadCard(slug);
  const bookTitle = card?.book?.title;
  if (!card || !bookTitle) {
    return {
      title: "Shared favorite",
      description: "This shared book card is unavailable or private.",
      robots: { index: false, follow: false },
    };
  }

  const author = card.book?.author ? ` by ${card.book.author}` : "";
  const reader = readerName(card);
  const readerSuffix = reader ? ` · ${reader}` : "";
  const title = `${bookTitle}${author}`;
  const description = (
    card.note?.trim() ||
    `A favorite book shared on ${SITE_NAME}${readerSuffix}.`
  ).slice(0, 160);
  const images = ogImages(card.book);
  const canonical = `/share/${slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      type: "article",
      siteName: SITE_NAME,
      url: absoluteUrl(canonical),
      images,
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: images.map((image) => image.url),
    },
  };
}

export default async function ShareLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const card = await loadCard(slug);
  const book = card?.book;
  const publicCard = Boolean(card && book?.title);

  const jsonLd = publicCard
    ? {
        "@context": "https://schema.org",
        "@type": "Book",
        name: book?.title,
        author: book?.author
          ? { "@type": "Person", name: book.author }
          : undefined,
        isbn: book?.isbn || undefined,
        description: book?.description || undefined,
        image: book?.coverImage || undefined,
        genre: book?.genre || undefined,
        numberOfPages: book?.pageCount || undefined,
        url: absoluteUrl(`/share/${slug}`),
        ...(book?.averageRating || book?.rating
          ? {
              aggregateRating: {
                "@type": "AggregateRating",
                ratingValue: book.averageRating ?? book.rating,
                ratingCount: book.ratingsCount ?? undefined,
                bestRating: "5",
                worstRating: "1",
              },
            }
          : {}),
      }
    : null;

  return (
    <>
      {jsonLd ? (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      ) : null}
      {children}
    </>
  );
}
