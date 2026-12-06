"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, BookMarked, Compass } from "lucide-react";

export default function NotFound() {
  return (
    <main data-not-found-shell="true" className="flex min-h-[100dvh] items-center justify-center overflow-x-clip bg-transparent px-4 py-8 text-ink sm:px-6 sm:py-12">
      <section className="liquid-glass w-full max-w-[calc(100vw-2rem)] rounded-[2rem] border border-line bg-transparent p-5 text-center shadow-xl sm:max-w-2xl sm:p-12">
        <Link href="/" className="mx-auto flex w-fit items-center gap-2 font-serif text-lg font-semibold text-ink">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-accent text-on-accent">
            <BookMarked className="h-5 w-5" />
          </span>
          BookShelf
        </Link>
        <p className="mt-10 inline-flex rounded-full border border-accent/30 bg-accent/10 px-4 py-2 text-xs font-bold uppercase tracking-[0.16em] text-accent">
          404 · Page not found on this shelf
        </p>
        <h1 className="mt-6 font-serif text-4xl font-semibold tracking-tight sm:text-5xl">
          This page wandered off the bookshelf.
        </h1>
        <p className="mx-auto mt-4 max-w-lg text-sm leading-7 text-ink-soft sm:text-base">
          The route or book you’re looking for doesn’t exist, may have moved, or needs a fresh search.
        </p>
        <div className="mx-auto mt-8 flex w-full max-w-md flex-col items-stretch justify-center gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Link href="/home" className="btn btn-primary min-h-11 rounded-full px-5">
            Back to Home <ArrowRight className="h-4 w-4" />
          </Link>
          <Link href="/search" className="btn btn-secondary min-h-11 rounded-full px-5">
            <Compass className="h-4 w-4" /> Explore Books
          </Link>
          <Link href="/" className="btn btn-ghost min-h-11 rounded-full px-5">
            Landing Page
          </Link>
          <button type="button" onClick={() => window.history.back()} className="btn btn-ghost min-h-11 cursor-pointer rounded-full px-5">
            <ArrowLeft className="h-4 w-4" /> Go Back
          </button>
        </div>
      </section>
    </main>
  );
}
