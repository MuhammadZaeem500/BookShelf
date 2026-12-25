import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import PublicPageShell from "@/components/public/PublicPageShell";
import { GENRES, getBooksForGenre } from "@/lib/genres";
import {
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  TWITTER_IMAGE,
  absoluteUrl,
} from "@/lib/seo";

const TITLE = "Browse books by genre";
const DESCRIPTION =
  "Browse book recommendations by genre on BookShelf — literary fiction, sci-fi, mystery, philosophy, biography, and romance.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/genres" },
  openGraph: {
    type: "website",
    url: absoluteUrl("/genres"),
    siteName: SITE_NAME,
    title: `${TITLE} · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: `${TITLE} · ${SITE_NAME}`,
    description: DESCRIPTION,
    images: [TWITTER_IMAGE],
  },
};

export default function GenresPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${TITLE} · ${SITE_NAME}`,
    description: DESCRIPTION,
    url: absoluteUrl("/genres"),
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: "https://www.booksshelf.me" },
    mainEntity: {
      "@type": "ItemList",
      itemListElement: GENRES.map((genre, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: `${genre.name} books`,
        url: absoluteUrl(`/genres/${genre.slug}`),
      })),
    },
  };

  return (
    <PublicPageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            Explore by genre
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
            Find your next book by genre
          </h1>
          <p className="mt-5 text-base leading-7 text-ink-soft sm:text-lg">
            {SITE_DESCRIPTION} Start with a genre you love, then build a shelf
            that reflects your taste.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {GENRES.map((genre) => {
            const books = getBooksForGenre(genre.name);
            return (
              <article
                key={genre.slug}
                className="liquid-glass flex flex-col rounded-2xl border border-line bg-surface p-6"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent">
                  <BookOpen className="h-5 w-5" />
                </span>
                <h2 className="mt-4 font-serif text-2xl font-semibold">
                  <Link href={`/genres/${genre.slug}`} className="hover:text-accent">
                    {genre.name}
                  </Link>
                </h2>
                <p className="mt-2 flex-1 text-sm leading-6 text-ink-soft">
                  {genre.tagline}
                </p>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-ink-soft">
                  {books.length} featured {books.length === 1 ? "book" : "books"}
                </p>
                <Link
                  href={`/genres/${genre.slug}`}
                  className="mt-4 flex items-center gap-2 text-sm font-semibold text-accent hover:underline"
                >
                  Browse {genre.name} <ArrowRight className="h-4 w-4" />
                </Link>
              </article>
            );
          })}
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-serif text-2xl font-semibold">
              Keep every genre on one shelf
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-ink-soft">
              Track what you read, rate and review books, set a reading goal,
              and share favorites with friends on BookShelf.
            </p>
          </div>
          <Link
            href="/auth/sign-up"
            className="btn btn-primary min-h-11 shrink-0 rounded-full px-5 text-sm"
          >
            Start your BookShelf <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </PublicPageShell>
  );
}
