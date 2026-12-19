"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import {
  ArrowDown, ArrowRight, Bell, BookMarked, BookOpen, Check, Goal, Heart,
  LibraryBig, Moon, Search, Share2, Sparkles, Star, Sun, Users,
  BookOpenCheck,
} from "lucide-react";

const features = [
  {
    icon: LibraryBig,
    title: "Track every stage of your reading",
    text: "Move books between Currently Reading, Want to Read, Finished, and Favorites, and update page-by-page progress.",
    benefit: "Never lose track of what you’re reading or forget a book recommendation again.",
  },
  {
    icon: BookOpenCheck,
    title: "Reading diary, ratings & reviews",
    text: "Log completion dates, star ratings, and personal reviews in a chronological Reading Diary.",
    benefit: "Build a lasting personal archive of every book you’ve experienced and how it moved you.",
  },
  {
    icon: Search,
    title: "Follow authors & discover effortlessly",
    text: "Follow favorite authors, browse genres and trending books, explore personalized recommendations, or search by title, author, genre, date, language, and ISBN.",
    benefit: "Always know what to read next based on your taste and favorite writers.",
  },
  {
    icon: Goal,
    title: "Reading goals & weekly stats",
    text: "Set an annual target and track finished, currently reading, and Want to Read counts, plus weekly stats on your Home dashboard.",
    benefit: "Stay motivated and build a consistent reading habit all year long.",
  },
  {
    icon: Users,
    title: "Follow friends & see reading activity",
    text: "Search readers, send or accept friend requests, follow friends, visit profiles, and see what they start, finish, rate, and review in your Activity Feed.",
    benefit: "Turn solitary reading into a shared experience with people whose taste you trust.",
  },
  {
    icon: Bell,
    title: "Real-time notifications, day or night",
    text: "Get instant updates about follows, friend requests, and interactions with your reading journey, with light and dark themes across mobile and desktop.",
    benefit: "Stay connected to your reading circle in a calm interface tailored to day or night reading.",
  },
];

const genres = ["Literary Fiction", "Sci-Fi", "Mystery", "Philosophy", "Biography", "Romance"];
const samples = [
  { title: "The Remains of the Day", author: "Kazuo Ishiguro", tone: "from-[#8C5B3F] to-[#412A25]", genre: "Literary Fiction", rating: "4.6", status: "Want to Read" },
  { title: "The Waves", author: "Virginia Woolf", tone: "from-[#A67859] to-[#49352D]", genre: "Literary Fiction", rating: "4.4", status: "Favorite" },
  { title: "The Left Hand of Darkness", author: "Ursula K. Le Guin", tone: "from-[#637477] to-[#263D48]", genre: "Sci-Fi", rating: "4.7", status: "Currently Reading" },
  { title: "Solaris", author: "Stanisław Lem", tone: "from-[#617F91] to-[#1D3040]", genre: "Sci-Fi", rating: "4.3", status: "Want to Read" },
  { title: "The Name of the Rose", author: "Umberto Eco", tone: "from-[#B28347] to-[#583D2B]", genre: "Mystery", rating: "4.5", status: "Finished" },
  { title: "The Thursday Murder Club", author: "Richard Osman", tone: "from-[#9A6B54] to-[#49302A]", genre: "Mystery", rating: "4.2", status: "Want to Read" },
  { title: "The Republic", author: "Plato", tone: "from-[#B39A6C] to-[#554936]", genre: "Philosophy", rating: "4.1", status: "Currently Reading" },
  { title: "Meditations", author: "Marcus Aurelius", tone: "from-[#8D806B] to-[#37342F]", genre: "Philosophy", rating: "4.6", status: "Favorite" },
  { title: "The Story of Art", author: "E. H. Gombrich", tone: "from-[#B77A54] to-[#55382E]", genre: "Biography", rating: "4.5", status: "Finished" },
  { title: "Long Walk to Freedom", author: "Nelson Mandela", tone: "from-[#6F876D] to-[#293F36]", genre: "Biography", rating: "4.8", status: "Favorite" },
  { title: "Persuasion", author: "Jane Austen", tone: "from-[#B8797D] to-[#58363F]", genre: "Romance", rating: "4.7", status: "Finished" },
  { title: "The Time Traveler's Wife", author: "Audrey Niffenegger", tone: "from-[#927B91] to-[#3E344B]", genre: "Romance", rating: "4.3", status: "Want to Read" },
];

function useMounted() {
  return useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
}

function ThemeToggle() {
  const mounted = useMounted();
  const { resolvedTheme, setTheme } = useTheme();
  const dark = mounted && resolvedTheme === "dark";
  return (
    <button
      type="button"
      onClick={() => setTheme(dark ? "light" : "dark")}
      aria-label={dark ? "Switch to light mode" : "Switch to dark mode"}
      className="btn btn-ghost h-10 w-10 rounded-full"
    >
      {dark ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
    </button>
  );
}

function LandingPage() {
  const [selectedGenre, setSelectedGenre] = useState("Literary Fiction");
  const visibleSamples = samples.filter((book) => book.genre === selectedGenre);

  const scrollToFeatures = () => {
    document.getElementById("features")?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="w-full max-w-full min-h-dvh overflow-x-clip text-ink">
      <header className="sticky top-0 z-40 border-b border-shell-border bg-surface/75 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-3 sm:flex-nowrap sm:gap-3 sm:px-6 lg:px-8">
          <Link href="/" className="flex min-w-0 shrink-0 items-center gap-2.5" aria-label="BookShelf home">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-on-accent">
              <BookMarked className="h-5 w-5" />
            </span>
            <span className="hidden font-serif text-xl font-semibold tracking-tight sm:inline">BookShelf</span>
          </Link>
          <nav aria-label="Landing page" className="hidden items-center gap-7 text-sm font-medium text-ink-soft md:flex">
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#benefits" className="hover:text-ink">Benefits</a>
            <a href="#how-it-works" className="hover:text-ink">How It Works</a>
          </nav>
          <div className="flex min-w-0 max-w-full shrink-0 items-center gap-1 sm:gap-2">
            <ThemeToggle />
            <Link href="/auth/sign-in" className="btn btn-secondary min-h-11 max-w-full rounded-full px-2 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm">Sign In</Link>
            <Link href="/auth/sign-up" className="btn btn-primary min-h-11 max-w-full rounded-full px-2 py-2 text-xs sm:px-5 sm:py-2.5 sm:text-sm">Get Started</Link>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl overflow-x-clip px-3 sm:px-6 lg:px-8">
        <section className="grid min-h-[calc(100dvh-4rem)] items-center gap-12 py-16 sm:py-20 lg:grid-cols-[1.05fr_.95fr] lg:gap-16 lg:py-24">
          <div className="mx-auto max-w-2xl text-center lg:mx-0 lg:text-left">
            <span className="mb-6 inline-flex max-w-full whitespace-normal items-center justify-center gap-2 rounded-full border border-line bg-surface/60 px-3.5 py-1.5 text-center text-xs font-semibold leading-snug text-accent sm:px-4 sm:py-2 sm:text-sm">
              <Sparkles className="h-4 w-4" /> Your reading life, beautifully gathered
            </span>
            <h1 className="font-serif text-3xl font-semibold leading-[1.1] tracking-[-0.035em] sm:text-5xl lg:text-6xl">
              Make every book
              <span className="block text-accent">part of your story.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl px-1 text-sm leading-7 text-ink-soft sm:text-lg lg:mx-0">
              Keep track of what you read, discover what to pick up next, and share the books you love with friends.
            </p>
            <div className="mx-auto mt-8 flex w-full max-w-md flex-col items-stretch justify-center gap-3 sm:flex-row sm:items-center lg:mx-0 lg:justify-start">
              <Link href="/auth/sign-up" className="btn btn-primary min-h-12 w-full rounded-full px-6 text-sm sm:w-auto">
                Start Your Bookshelf <ArrowRight className="h-4 w-4" />
              </Link>
              <a href="#features" onClick={(event) => { event.preventDefault(); scrollToFeatures(); }} className="btn btn-secondary min-h-12 w-full cursor-pointer rounded-full px-6 text-center text-sm sm:w-auto">
                Explore Features
              </a>
            </div>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-center text-xs text-ink-soft lg:justify-start">
              <span className="flex -space-x-2">
                {["R", "M", "A"].map((letter, i) => (
                  <span key={letter} className={`flex h-7 w-7 items-center justify-center rounded-full border-2 border-canvas text-[10px] font-semibold text-white`} style={{ backgroundColor: `var(--avatar-${i + 1})` }}>{letter}</span>
                ))}
              </span>
              <span>A calmer, more connected way to read.</span>
            </div>
          </div>

          <div className="relative mx-auto w-full max-w-lg">
            <div aria-hidden="true" className="absolute -inset-8 rounded-[3rem] bg-accent/10 blur-3xl" />
            <div className="liquid-glass relative w-full max-w-full min-w-0 overflow-hidden rounded-[2rem] border border-line bg-surface p-4 shadow-xl sm:p-6">
              <div className="flex min-w-0 items-center justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-ink-soft">Your reading desk</p>
                  <h2 className="mt-1 break-words font-serif text-xl font-semibold">A little progress, every day</h2>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 text-accent"><BookOpen className="h-5 w-5" /></span>
              </div>
              <div className="mt-6 flex min-w-0 gap-3 rounded-2xl border border-line bg-surface/70 p-3 sm:gap-4 sm:p-4">
                <div className="flex h-24 w-16 shrink-0 items-center justify-center rounded-lg bg-linear-to-br from-[#B7794D] via-[#714331] to-[#34251F] p-2 text-center text-[10px] font-semibold uppercase leading-4 tracking-widest text-[#FFF5E7] shadow-md sm:h-28 sm:w-20">
                  The<br />Book of<br />Days
                </div>
                <div className="min-w-0 flex-1 py-1">
                  <p className="text-xs font-semibold text-accent">CURRENTLY READING</p>
                  <h3 className="mt-1 font-serif text-lg font-semibold">The Book of Days</h3>
                  <p className="text-sm text-ink-soft">M. L. Rowan</p>
                  <div className="mt-4 flex min-w-0 flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
                    <span className="min-w-0">Page 184 of 320</span><span className="shrink-0 font-semibold text-ink">58%</span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-subtle">
                    <div className="h-full w-[58%] rounded-full bg-accent" />
                  </div>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-subtle/60 p-4">
                <div>
                  <p className="text-xs text-ink-soft">Your 2026 reading goal</p>
                  <p className="mt-1 font-serif text-lg font-semibold">12 of 20 books</p>
                </div>
                <div role="img" className="flex items-center gap-1" aria-label="Rated 4 out of 5 stars">
                  {[1, 2, 3, 4, 5].map((n) => <Star key={n} className={`h-4 w-4 ${n < 5 ? "fill-star text-star" : "text-muted"}`} />)}
                </div>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-ink-soft">
                <Check className="h-4 w-4 text-accent-sage" /> One home for your shelves, notes, and reading friends.
              </div>
              <div className="mt-4 flex min-w-0 items-center gap-3 rounded-2xl border border-line bg-surface/60 p-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-accent-sage/15 text-xs font-semibold text-accent-sage">AM</span>
                <p className="min-w-0 flex-1 truncate text-xs text-ink-soft"><strong className="text-ink">Avery</strong> finished <em className="font-serif text-ink">Beloved</em> and left a review</p>
                <Heart className="h-4 w-4 shrink-0 text-accent" />
              </div>
            </div>
            <button type="button" onClick={scrollToFeatures} className="mx-auto mt-7 flex w-fit cursor-pointer items-center gap-2 text-xs font-semibold text-ink-soft transition-colors hover:text-accent">
              See what you can do <ArrowDown className="h-4 w-4" />
            </button>
          </div>
        </section>

        <section id="features" className="scroll-mt-24 py-16 sm:py-20">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Made for your reading life</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold tracking-tight sm:text-4xl">Everything you need between the covers</h2>
            <p className="mt-4 leading-7 text-ink-soft">From the first page to the last, keep your books and your reading community close.</p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text, benefit }, i) => (
              <article key={title} className="liquid-glass rounded-2xl border border-line bg-surface p-5 sm:p-6">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/10 text-accent"><Icon className="h-5 w-5" /></span>
                <p className="mt-5 text-xs font-semibold text-ink-soft">0{i + 1}</p>
                <h3 className="mt-1 font-serif text-xl font-semibold">{title}</h3>
                <p className="mt-3 text-sm leading-6 text-ink-soft">{text}</p>
                <div className="mt-4 border-t border-line pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-accent">The benefit</p>
                  <p className="mt-1 text-sm leading-6 text-ink-soft">{benefit}</p>
                </div>
              </article>
            ))}
          </div>
        </section>

        <section id="benefits" className="scroll-mt-24 py-2">
          <div className="liquid-glass grid gap-5 rounded-2xl border border-line bg-surface p-5 sm:grid-cols-3 sm:p-7">
            {[
              ["Keep your reading life together", "One calm home for your shelves, reading notes, reviews, and goals."],
              ["Find books that feel like you", "Discover by genre and author, and let your shelves shape recommendations."],
              ["Make reading more social", "Share progress and celebrate books with friends who get it."],
            ].map(([title, text]) => <div key={title}>
              <h3 className="font-serif text-lg font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">{text}</p>
            </div>)}
          </div>
        </section>

        <section id="how-it-works" className="scroll-mt-24 py-16 sm:py-20">
          <div className="liquid-glass rounded-[2rem] border border-line bg-surface p-6 sm:p-10 lg:p-12">
            <div className="mx-auto max-w-2xl text-center">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">A simple rhythm</p>
              <h2 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">Your next chapter starts here</h2>
            </div>
            <div className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6">
              {[
                ["01", Search, "Build Your Shelves", "Find books and organize them into the shelves that fit your reading life."],
                ["02", BookOpenCheck, "Log Progress & Reviews", "Track pages, celebrate finished books, and keep your thoughts in your diary."],
                ["03", Share2, "Follow Authors & Friends", "Discover favorite writers, connect with readers, and reach your goals together."],
              ].map(([number, Icon, title, text]) => {
                const StepIcon = Icon as typeof Search;
                return <div key={number as string} className="relative text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent/10 text-accent"><StepIcon className="h-5 w-5" /></span>
                  <p className="mt-4 text-xs font-bold tracking-widest text-accent">{number as string}</p>
                  <h3 className="mt-1 font-serif text-xl font-semibold">{title as string}</h3>
                  <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-ink-soft">{text as string}</p>
                </div>;
              })}
            </div>
          </div>
        </section>

        <section id="discover" className="scroll-mt-24 py-16 sm:py-20">
          <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">A world between the covers</p>
              <h2 className="mt-3 font-serif text-3xl font-semibold sm:text-4xl">Follow your curiosity</h2>
            </div>
            <p className="max-w-md text-sm leading-6 text-ink-soft">Browse by mood, genre, or the author you can never read just once.</p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {genres.map((genre) => (
              <button
                key={genre}
                type="button"
                onClick={() => setSelectedGenre(genre)}
                aria-pressed={selectedGenre === genre}
                className={`cursor-pointer rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                  selectedGenre === genre
                    ? "border-accent/30 bg-accent/10 text-accent"
                    : "border-line bg-surface/60 text-ink-soft hover:border-accent/40 hover:text-accent"
                }`}
              >
                {genre}
              </button>
            ))}
          </div>
          <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleSamples.map((book) => (
              <Link
                key={book.title}
                href={`/search?genre=${encodeURIComponent(book.genre)}`}
                className="liquid-glass group flex min-w-0 items-center gap-4 rounded-2xl border border-line bg-surface p-4 transition-transform hover:-translate-y-0.5"
              >
                <div className={`flex h-28 w-[4.5rem] shrink-0 items-end rounded-lg bg-linear-to-br ${book.tone} p-2 text-[9px] font-bold uppercase leading-3 tracking-widest text-white shadow-md`}>
                  <span>{book.title}</span>
                </div>
                <div className="min-w-0">
                  <span className="rounded-full bg-accent/10 px-2.5 py-1 text-[10px] font-semibold text-accent">{book.genre}</span>
                  <h3 className="mt-3 line-clamp-2 font-serif text-lg font-semibold group-hover:text-accent">{book.title}</h3>
                  <p className="mt-1 text-sm text-ink-soft">{book.author}</p>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="flex items-center gap-1 text-star"><Star className="h-3.5 w-3.5 fill-star" /><span className="text-xs font-semibold text-ink-soft">{book.rating}</span></span>
                    <span className="rounded-full bg-subtle px-2 py-1 text-[10px] font-semibold text-ink-soft">{book.status}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
          <Link href={`/search?genre=${encodeURIComponent(selectedGenre)}`} className="mx-auto mt-6 flex w-fit items-center gap-2 text-sm font-semibold text-accent hover:underline">
            Explore more in {selectedGenre} <ArrowRight className="h-4 w-4" />
          </Link>
        </section>

        <section className="py-16 sm:py-20">
          <div className="liquid-glass relative overflow-hidden rounded-[2rem] border border-line bg-surface px-6 py-12 text-center sm:px-12 sm:py-16">
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-linear-to-br from-accent/10 via-transparent to-accent-secondary/10" />
            <div className="relative mx-auto max-w-2xl">
              <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-accent text-on-accent"><Heart className="h-5 w-5" /></span>
              <h2 className="mt-5 font-serif text-3xl font-semibold sm:text-4xl">There&apos;s a place for every book you love.</h2>
              <p className="mx-auto mt-4 max-w-xl leading-7 text-ink-soft">Start your free bookshelf, set a reading goal, and make your next read a little more meaningful.</p>
              <Link href="/auth/sign-up" className="btn btn-primary mt-7 min-h-12 max-w-full rounded-full px-5 sm:px-7">Create Your Free Account <ArrowRight className="h-4 w-4" /></Link>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-shell-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-4 px-4 pb-[calc(2rem+env(safe-area-inset-bottom))] pt-7 text-sm text-ink-soft sm:flex-row sm:px-6 lg:px-8">
          <Link href="/" className="flex items-center gap-2 font-serif font-semibold text-ink"><BookMarked className="h-4 w-4 text-accent" /> BookShelf</Link>
          <nav aria-label="Footer" className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link href="/auth/sign-in" className="hover:text-ink">Sign In</Link>
            <Link href="/auth/sign-up" className="hover:text-ink">Register</Link>
            <a href="#features" className="hover:text-ink">Explore</a>
            <ThemeToggle />
          </nav>
          <p className="text-xs">A little more room for reading.</p>
        </div>
      </footer>
    </div>
  );
}

export default function LandingPageRoot() {
  return <LandingPage />;
}
