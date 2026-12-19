import type { Metadata } from "next";

type ShareCard = {
  note?: string | null;
  reader?: { name?: string | null } | null;
  book?: { title?: string | null; author?: string | null; coverImage?: string | null } | null;
};

async function loadCard(slug: string): Promise<ShareCard | null> {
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
    return { title: "Shared favorite", robots: { index: false, follow: false } };
  }
  const author = card.book?.author ? ` by ${card.book.author}` : "";
  const reader = card.reader?.name ? ` · ${card.reader.name}` : "";
  const title = `${bookTitle}${author}`;
  const description = (card.note?.trim() || `A favorite book shared on Book Shelf${reader}.`).slice(0, 160);
  const images = card.book?.coverImage ? [{ url: card.book.coverImage }] : undefined;
  return {
    title,
    description,
    alternates: { canonical: `/share/${slug}` },
    openGraph: { title, description, type: "article", images },
    twitter: { card: images ? "summary_large_image" : "summary", title, description, images: images?.map((i) => i.url) },
  };
}

export default function ShareLayout({ children }: { children: React.ReactNode }) {
  return children;
}
