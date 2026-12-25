import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, Minus, Star } from "lucide-react";
import PublicPageShell from "@/components/public/PublicPageShell";
import {
  features,
  genres,
  howItWorksSteps,
  samples,
} from "@/lib/landing-data";
import {
  OG_IMAGE,
  SITE_NAME,
  SITE_URL,
  TWITTER_IMAGE,
} from "@/lib/seo";

const PAGE_PATH = "/alternatives/goodreads";
const PAGE_TITLE = "A Calmer Goodreads Alternative · BookShelf";
const PAGE_DESCRIPTION =
  "BookShelf is a calmer Goodreads alternative for tracking books, keeping a reading diary, setting goals, and sharing favorite books with friends.";

export const metadata: Metadata = {
  title: { absolute: PAGE_TITLE },
  description: PAGE_DESCRIPTION,
  alternates: { canonical: `${SITE_URL}${PAGE_PATH}` },
  openGraph: {
    type: "website",
    url: `${SITE_URL}${PAGE_PATH}`,
    siteName: SITE_NAME,
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    images: [TWITTER_IMAGE],
  },
};

const comparisonRows: Array<{
  feature: string;
  bookshelf: string;
  goodreads: string;
}> = [
  {
    feature: "Core focus",
    bookshelf:
      "A calm, focused reading tracker built around your shelves, diary, goals, and reading friends.",
    goodreads:
      "A large book catalog and community owned by Amazon, with reviews, lists, and author pages.",
  },
  {
    feature: "Reading tracker & diary",
    bookshelf:
      "Currently Reading, Want to Read, Finished, and Favorites shelves with a chronological reading diary, star ratings, and personal reviews.",
    goodreads:
      "Read, Currently Reading, and Want to Read shelves with reviews and reading challenges.",
  },
  {
    feature: "Reading goals & stats",
    bookshelf:
      "Set an annual reading goal and see finished, reading, and want-to-read counts plus weekly reading stats.",
    goodreads: "Annual Reading Challenge with progress tracking.",
  },
  {
    feature: "Recommendations",
    bookshelf:
      "Recommendations shaped by the authors and genres on your shelves, with a clear explanation of why a book matches your taste.",
    goodreads:
      "Recommendations based on shelved books, ratings, and community activity.",
  },
  {
    feature: "Sharing favorite books",
    bookshelf:
      "Create a clean public share card for a favorite book, with a note and rich previews for Reddit, X, LinkedIn, and Discord.",
    goodreads:
      "Share reviews, updates, and book links inside the Goodreads community.",
  },
  {
    feature: "Social reading",
    bookshelf:
      "Follow friends, send friend requests, and see what they start, finish, rate, and review in an activity feed.",
    goodreads:
      "Follow friends and authors, join groups, and comment on reviews.",
  },
  {
    feature: "Cost",
    bookshelf: "Free to create an account and track your reading.",
    goodreads: "Free to use.",
  },
];

const whyReadersSwitch = [features[0], features[1], features[3]];

const faqs: Array<{ question: string; answer: string }> = [
  {
    question: "Is BookShelf a free alternative to Goodreads?",
    answer:
      "Yes. BookShelf is free to use. You can create an account, track books across your shelves, rate and review what you read, set a reading goal, and follow friends.",
  },
  {
    question: "How is BookShelf different from Goodreads?",
    answer:
      "BookShelf is a focused reading tracker designed around a calm interface, clear shelves, a reading diary, goals, and personalised recommendations. Goodreads is a much larger catalog and community owned by Amazon.",
  },
  {
    question: "Can I track reading goals, reviews, and a reading diary on BookShelf?",
    answer:
      "Yes. BookShelf includes an annual reading goal, weekly reading stats, and a chronological reading diary where you can log completion dates, star ratings, and personal reviews.",
  },
  {
    question: "Can I share favorite books with friends on BookShelf?",
    answer:
      "Yes. You can turn a favorite book into a public share card with a personal note, and follow friends to see what they are reading, finishing, and reviewing.",
  },
];

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((faq) => ({
    "@type": "Question",
    name: faq.question,
    acceptedAnswer: { "@type": "Answer", text: faq.answer },
  })),
};

export default function GoodreadsAlternativePage() {
  return (
    <PublicPageShell>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd) }}
      />

      <section className="mx-auto w-full max-w-6xl px-4 pb-14 pt-16 sm:px-6 sm:pb-20 sm:pt-24 lg:px-8">
        <div className="max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            Goodreads alternative
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            All the joy of tracking books. None of the clutter.
          </h1>
          <p className="mt-5 text-base leading-7 text-ink-soft sm:text-lg">
            Goodreads is a huge book community. BookShelf is a focused reading
            tracker for people who want a peaceful place to log books, keep a
            reading diary, set goals, and share the books they love without the
            noise.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/auth/sign-up"
              className="btn btn-primary min-h-12 rounded-full px-6 text-sm"
            >
              Create your free account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="#comparison"
              className="btn btn-secondary min-h-12 rounded-full px-6 text-sm"
            >
              Compare with Goodreads
            </Link>
          </div>
        </div>
      </section>

      <section
        id="comparison"
        aria-labelledby="comparison-heading"
        className="mx-auto w-full max-w-6xl scroll-mt-24 px-4 pb-14 sm:px-6 sm:pb-20 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            Side by side
          </p>
          <h2
            id="comparison-heading"
            className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            BookShelf vs. Goodreads at a glance
          </h2>
          <p className="mt-4 leading-7 text-ink-soft">
            Both services help you keep track of books. Here is how they compare
            on the features readers use most.
          </p>
        </div>

        <div className="mt-8 overflow-x-auto rounded-2xl border border-line bg-surface">
          <table className="w-full min-w-[720px] border-collapse text-left text-sm">
            <caption className="sr-only">
              Feature comparison between BookShelf and Goodreads
            </caption>
            <thead>
              <tr className="border-b border-line bg-subtle/60">
                <th scope="col" className="px-5 py-4 font-semibold">
                  Feature
                </th>
                <th scope="col" className="px-5 py-4 font-semibold text-accent">
                  BookShelf
                </th>
                <th scope="col" className="px-5 py-4 font-semibold">
                  Goodreads
                </th>
              </tr>
            </thead>
            <tbody>
              {comparisonRows.map((row) => (
                <tr key={row.feature} className="border-b border-line last:border-b-0">
                  <th scope="row" className="align-top px-5 py-4 font-semibold">
                    {row.feature}
                  </th>
                  <td className="align-top px-5 py-4 text-ink-soft">
                    <span className="flex gap-2">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-accent-sage" />
                      <span>{row.bookshelf}</span>
                    </span>
                  </td>
                  <td className="align-top px-5 py-4 text-ink-soft">
                    <span className="flex gap-2">
                      <Minus className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                      <span>{row.goodreads}</span>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <nav
          aria-label="Browse books by genre"
          className="mt-6 flex flex-wrap items-center gap-2 text-sm"
        >
          <span className="font-semibold text-ink">Browse by genre:</span>
          {genres.map((genre) => (
            <Link
              key={genre.slug}
              href={`/genres/${genre.slug}`}
              className="rounded-full border border-line bg-surface px-3 py-1.5 text-xs font-semibold text-ink-soft transition-colors hover:border-accent/40 hover:text-accent"
            >
              {genre.name}
            </Link>
          ))}
        </nav>
      </section>

      <section
        aria-labelledby="reader-favorites-heading"
        className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20 lg:px-8"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
              Reader favorites
            </p>
            <h2
              id="reader-favorites-heading"
              className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              Books readers love on BookShelf
            </h2>
          </div>
          <Link
            href="/genres"
            className="text-sm font-semibold text-accent hover:underline"
          >
            Explore all genres
          </Link>
        </div>
        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {samples.slice(0, 3).map((book) => (
            <article
              key={book.title}
              className="liquid-glass flex gap-4 rounded-2xl border border-line bg-surface p-4"
            >
              <div
                className={`flex h-28 w-[4.5rem] shrink-0 items-end rounded-lg bg-linear-to-br ${book.tone} p-2 text-[9px] font-bold uppercase leading-3 tracking-widest text-white shadow-md`}
              >
                <span>{book.title}</span>
              </div>
              <div className="min-w-0">
                <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-semibold text-accent">
                  {book.genre}
                </span>
                <h3 className="mt-2 line-clamp-2 font-serif text-lg font-semibold">
                  {book.title}
                </h3>
                <p className="mt-1 text-sm text-ink-soft">{book.author}</p>
                <span className="mt-2 flex items-center gap-1 text-xs font-semibold text-ink-soft">
                  <Star className="h-3.5 w-3.5 fill-star text-star" />
                  {book.rating}
                </span>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="why-switch-heading"
        className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            Why readers switch
          </p>
          <h2
            id="why-switch-heading"
            className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            A reading tracker that stays out of your way
          </h2>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-3">
          {whyReadersSwitch.map(({ icon: Icon, title, text, benefit }, index) => (
            <article
              key={title}
              className="liquid-glass rounded-2xl border border-line bg-surface p-6"
            >
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <Icon className="h-5 w-5" />
              </span>
              <p className="mt-5 text-xs font-semibold text-ink-soft">
                0{index + 1}
              </p>
              <h3 className="mt-1 font-serif text-xl font-semibold">{title}</h3>
              <p className="mt-3 text-sm leading-6 text-ink-soft">{text}</p>
              <p className="mt-4 border-t border-line pt-3 text-sm leading-6 text-ink-soft">
                <span className="font-semibold text-accent">The benefit: </span>
                {benefit}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section
        aria-labelledby="get-started-heading"
        className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20 lg:px-8"
      >
        <div className="liquid-glass rounded-[2rem] border border-line bg-surface p-6 sm:p-10 lg:p-12">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
              A simple rhythm
            </p>
            <h2
              id="get-started-heading"
              className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl"
            >
              How to Get Started
            </h2>
          </div>
          <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
            {howItWorksSteps.map(({ number, icon: StepIcon, title, text }) => (
              <div key={number} className="relative text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent">
                  <StepIcon className="h-5 w-5" />
                </span>
                <p className="mt-4 text-xs font-bold tracking-widest text-accent">
                  {number}
                </p>
                <h3 className="mt-1 font-serif text-xl font-semibold">{title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-ink-soft">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section
        aria-labelledby="faq-heading"
        className="mx-auto w-full max-w-6xl px-4 pb-14 sm:px-6 sm:pb-20 lg:px-8"
      >
        <div className="max-w-2xl">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">
            Questions
          </p>
          <h2
            id="faq-heading"
            className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl"
          >
            BookShelf vs. Goodreads FAQ
          </h2>
        </div>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {faqs.map((faq) => (
            <article
              key={faq.question}
              className="rounded-2xl border border-line bg-surface p-6"
            >
              <h3 className="font-serif text-lg font-semibold">
                {faq.question}
              </h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                {faq.answer}
              </p>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto w-full max-w-6xl px-4 pb-16 sm:px-6 sm:pb-24 lg:px-8">
        <div className="liquid-glass relative overflow-hidden rounded-[2rem] border border-line bg-surface px-6 py-12 text-center sm:px-12 sm:py-16">
          <h2 className="font-serif text-3xl font-semibold sm:text-4xl">
            Start your reading life on BookShelf
          </h2>
          <p className="mx-auto mt-4 max-w-xl leading-7 text-ink-soft">
            Free to join. Track your shelves, set a reading goal, and share the
            books you love with friends.
          </p>
          <div className="mt-7 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/auth/sign-up"
              className="btn btn-primary min-h-12 rounded-full px-7 text-sm"
            >
              Create your free account <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/auth/sign-in"
              className="btn btn-secondary min-h-12 rounded-full px-7 text-sm"
            >
              Sign in
            </Link>
          </div>
        </div>
      </section>
    </PublicPageShell>
  );
}
