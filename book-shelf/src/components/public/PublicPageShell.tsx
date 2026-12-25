import Link from "next/link";
import { ArrowRight, BookMarked } from "lucide-react";
import { GENRES } from "@/lib/genres";

export default function PublicPageShell({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-dvh w-full flex-col overflow-x-clip bg-canvas text-ink">
      <header className="sticky top-0 z-40 border-b border-shell-border bg-surface/80 backdrop-blur-xl">
        <div className="mx-auto flex min-h-16 w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <Link
            href="/"
            className="flex shrink-0 items-center gap-2.5"
            aria-label="BookShelf home"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-on-accent">
              <BookMarked className="h-5 w-5" />
            </span>
            <span className="font-serif text-xl font-semibold tracking-tight">
              BookShelf
            </span>
          </Link>
          <nav
            aria-label="Public pages"
            className="hidden items-center gap-6 text-sm font-medium text-ink-soft md:flex"
          >
            <Link href="/genres" className="hover:text-ink">
              Genres
            </Link>
            <Link href="/alternatives/goodreads" className="hover:text-ink">
              Goodreads alternative
            </Link>
            <Link href="/#features" className="hover:text-ink">
              Features
            </Link>
          </nav>
          <div className="flex items-center gap-2">
            <Link
              href="/auth/sign-in"
              className="btn btn-secondary min-h-10 rounded-full px-4 text-sm"
            >
              Sign In
            </Link>
            <Link
              href="/auth/sign-up"
              className="btn btn-primary min-h-10 rounded-full px-4 text-sm"
            >
              Get Started <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-shell-border bg-surface/50">
        <div className="mx-auto grid w-full max-w-7xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-[1.2fr_1fr] lg:px-8">
          <div>
            <Link
              href="/"
              className="flex w-fit items-center gap-2 font-serif text-lg font-semibold"
            >
              <BookMarked className="h-4 w-4 text-accent" /> BookShelf
            </Link>
            <p className="mt-3 max-w-sm text-sm leading-6 text-ink-soft">
              A calmer way to track your reading, set goals, review books, and
              share the ones you love.
            </p>
            <Link
              href="/auth/sign-up"
              className="btn btn-primary mt-5 min-h-11 rounded-full px-5 text-sm"
            >
              Create your free account <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-6 text-sm">
            <div>
              <p className="font-semibold text-ink">Compare</p>
              <ul className="mt-3 space-y-2 text-ink-soft">
                <li>
                  <Link href="/alternatives/goodreads" className="hover:text-accent">
                    BookShelf vs Goodreads
                  </Link>
                </li>
                <li>
                  <Link href="/genres" className="hover:text-accent">
                    Browse all genres
                  </Link>
                </li>
                <li>
                  <Link href="/#features" className="hover:text-accent">
                    Features
                  </Link>
                </li>
              </ul>
            </div>
            <div>
              <p className="font-semibold text-ink">Genres</p>
              <ul className="mt-3 space-y-2 text-ink-soft">
                {GENRES.map((genre) => (
                  <li key={genre.slug}>
                    <Link
                      href={`/genres/${genre.slug}`}
                      className="hover:text-accent"
                    >
                      {genre.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
        <div className="border-t border-line px-4 py-4 text-center text-xs text-ink-soft">
          © {new Date().getFullYear()} BookShelf · Track, review, and discover books.
        </div>
      </footer>
    </div>
  );
}
