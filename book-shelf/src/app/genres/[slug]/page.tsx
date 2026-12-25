import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Star } from "lucide-react";
import PublicPageShell from "@/components/public/PublicPageShell";
import {
  GENRES,
  getBooksForGenre,
  getGenreBySlug,
} from "@/lib/genres";
import {
  OG_IMAGE,
  SITE_NAME,
  TWITTER_IMAGE,
  absoluteUrl,
} from "@/lib/seo";

type GenrePageProps = {
  params: Promise<{ slug: string }>;
};

export const dynamicParams = false;

export function generateStaticParams() {
  return GENRES.map((genre) => ({ slug: genre.slug }));
}

export async function generateMetadata({
  params,
}: GenrePageProps): Promise<Metadata> {
  const { slug } = await params;
  const genre = getGenreBySlug(slug);
  if (!genre) return {};

  const title = `${genre.name} books`;
  const description = `Discover notable ${genre.name.toLowerCase()} books on BookShelf. ${genre.tagline}`.slice(
    0,
    160,
  );
  const path = `/genres/${genre.slug}`;

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      type: "website",
      url: absoluteUrl(path),
      siteName: SITE_NAME,
      title: `${title} · ${SITE_NAME}`,
      description,
      images: [OG_IMAGE],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} · ${SITE_NAME}`,
      description,
      images: [TWITTER_IMAGE],
    },
  };
}

function bookJsonLd(book: {
  title: string;
  author: string;
  isbn: string;
  rating: string;
  ratingCount: number;
  description: string;
}) {
  return {
    "@type": "Book",
    name: book.title,
    author: { "@type": "Person", name: book.author },
    isbn: book.isbn,
    description: book.description,
    aggregateRating: {
      "@type": "AggregateRating",
      ratingValue: book.rating,
      ratingCount: book.ratingCount,
      bestRating: "5",
      worstRating: "1",
    },
  };
}

export default async function GenrePage({ params }: GenrePageProps) {
  const { slug } = await params;
  const genre = getGenreBySlug(slug);
  if (!genre) notFound();

  const books = getBooksForGenre(genre.name);
  const path = `/genres/${genre.slug}`;
  const otherGenres = GENRES.filter((item) => item.slug !== genre.slug);

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        name: `${genre.name} books · ${SITE_NAME}`,
        description: genre.description,
        url: absoluteUrl(path),
        isPartOf: {
          "@type": "WebSite",
          name: SITE_NAME,
          url: "https://www.booksshelf.me",
        },
        mainEntity: {
          "@type": "ItemList",
          itemListElement: books.map((book, index) => ({
            "@type": "ListItem",
            position: index + 1,
            item: bookJsonLd(book),
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "Home",
            item: "https://www.booksshelf.me/",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "Genres",
            item: absoluteUrl("/genres"),
          },
          {
            "@type": "ListItem",
            position: 3,
            name: genre.name,
            item: absoluteUrl(path),
          },
        ],
      },
    ],
  };

  return (
    <PublicPageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <section className="mx-auto w-full max-w-6xl px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-xs font-medium text-ink-soft">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-accent">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/genres" className="hover:text-accent">
                Genres
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-ink">
              {genre.name}
            </li>
          </ol>
        </nav>

        <div className="mt-8 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            BookShelf genre guide
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
            {genre.name} books
          </h1>
          <p className="mt-4 text-lg font-medium leading-7 text-ink">
            {genre.tagline}
          </p>
          <p className="mt-4 leading-7 text-ink-soft">{genre.description}</p>
        </div>

        <section aria-labelledby="featured-books" className="mt-12">
          <h2
            id="featured-books"
            className="font-serif text-2xl font-semibold sm:text-3xl"
          >
            Featured {genre.name.toLowerCase()} books
          </h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2">
            {books.map((book) => (
              <article
                key={book.title}
                className="liquid-glass flex gap-4 rounded-2xl border border-line bg-surface p-5"
              >
                <div
                  className={`flex h-36 w-24 shrink-0 items-end rounded-lg bg-linear-to-br ${book.tone} p-2 text-[9px] font-bold uppercase leading-3 tracking-widest text-white shadow-md`}
                >
                  <span>{book.title}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-semibold text-accent">
                    {book.genre}
                  </span>
                  <h3 className="mt-2 font-serif text-xl font-semibold leading-tight">
                    {book.title}
                  </h3>
                  <p className="mt-1 text-sm text-ink-soft">by {book.author}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                    <span className="flex items-center gap-1 font-semibold text-ink-soft">
                      <Star className="h-3.5 w-3.5 fill-star text-star" />
                      {book.rating}
                    </span>
                    <span className="text-ink-soft">
                      {book.ratingCount.toLocaleString("en-US")} ratings
                    </span>
                  </div>
                  <p className="mt-3 text-sm leading-6 text-ink-soft">
                    {book.description}
                  </p>
                  <p className="mt-2 text-xs text-ink-soft">ISBN {book.isbn}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="mt-12 rounded-2xl border border-line bg-surface p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-semibold">
            Explore more genres
          </h2>
          <div className="mt-4 flex flex-wrap gap-2">
            {otherGenres.map((item) => (
              <Link
                key={item.slug}
                href={`/genres/${item.slug}`}
                className="rounded-full border border-line bg-canvas/60 px-4 py-2 text-xs font-semibold text-ink-soft transition-colors hover:border-accent/40 hover:text-accent"
              >
                {item.name}
              </Link>
            ))}
          </div>
        </section>

        <section className="mt-8 flex flex-col items-start justify-between gap-4 rounded-2xl border border-line bg-surface p-6 sm:flex-row sm:items-center sm:p-8">
          <div>
            <h2 className="font-serif text-2xl font-semibold">
              Track your {genre.name.toLowerCase()} reading
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-ink-soft">
              Build your shelves, log reviews and ratings, set a yearly goal,
              and share favorite books with friends on BookShelf.
            </p>
          </div>
          <Link
            href="/auth/sign-up"
            className="btn btn-primary min-h-11 shrink-0 rounded-full px-5 text-sm"
          >
            Start your BookShelf <ArrowRight className="h-4 w-4" />
          </Link>
        </section>
      </section>
    </PublicPageShell>
  );
}
