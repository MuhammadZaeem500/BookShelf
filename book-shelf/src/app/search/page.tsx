"use client";

import { useState, useEffect } from "react";
import AccordionItem from "@/components/search/AccordionItem";
import BookSearchBox from "@/components/search/BookSearchBox";
import BookResultCard from "@/components/search/BookResultCard";
import { fetchApi } from "@/lib/api";
import { LibraryBookResult } from "@/types";
import {
  Type,
  PenTool,
  Tag,
  Calendar,
  Globe,
  Hash,
} from "lucide-react";

const popularAuthors = [
  "Colm Tóibín",
  "Sally Rooney",
  "Kazuo Ishiguro",
  "Zadie Smith",
  "Colson Whitehead",
  "James Clear",
  "Frank Herbert",
];

const genres = [
  "Fantasy",
  "Science Fiction",
  "Mystery",
  "Thriller",
  "Romance",
  "Horror",
  "Historical Fiction",
  "Biography",
  "Literary Fiction",
  "Adventure",
  "Self-Help",
  "Poetry",
  "Science",
  "Philosophy",
  "Graphic Novel",
  "Sci-Fi",
];

const quickSelectEras = [
  { label: "Classic", sub: "Before 1950" },
  { label: "Mid-Century", sub: "1950–1979" },
  { label: "Modern", sub: "1980–1999" },
  { label: "Contemporary", sub: "2000–2015" },
  { label: "Recent", sub: "2016 onwards" },
];

const languages = [
  "English",
  "Urdu",
  "Spanish",
  "French",
  "German",
  "Arabic",
  "Japanese",
  "Portuguese",
  "Italian",
  "Other",
];

export default function BookFinder() {
  const [activeSection, setActiveSection] = useState<string | null>("title");
  const [titleQuery, setTitleQuery] = useState("");
  const [authorQuery, setAuthorQuery] = useState("");
  const [selectedAuthor, setSelectedAuthor] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("");
  const [fromYear, setFromYear] = useState("1900");
  const [toYear, setToYear] = useState("2026");
  const [selectedLanguage, setSelectedLanguage] = useState("");
  const [isbnQuery, setIsbnQuery] = useState("");
  const [books, setBooks] = useState<LibraryBookResult[]>([]);
  const [loading, setLoading] = useState(false);
  const hasActiveQuery = Boolean(
    titleQuery.trim() ||
    authorQuery.trim() ||
    selectedAuthor ||
    selectedGenre ||
    selectedLanguage ||
    isbnQuery.trim() ||
    (fromYear && fromYear !== "1900")
  );

  const toggleSection = (section: string) => {
    setActiveSection(activeSection === section ? null : section);
  };

  useEffect(() => {

    if (!hasActiveQuery) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setBooks([]);
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setLoading(false);
      return;
    }

    const delayDebounceFn = setTimeout(async () => {
      setLoading(true);
      try {
        const searchParams = new URLSearchParams();

        if (titleQuery.trim()) searchParams.append("title", titleQuery.trim());
        
        const activeAuthor = authorQuery.trim() || selectedAuthor;
        if (activeAuthor) searchParams.append("author", activeAuthor);

        if (selectedGenre) searchParams.append("genre", selectedGenre);
        if (selectedLanguage) searchParams.append("language", selectedLanguage);
        if (isbnQuery.trim()) searchParams.append("isbn", isbnQuery.trim());

        if (fromYear && fromYear !== "1900") {
          searchParams.append("releaseDate", `${fromYear}-01-01`);
        }

        const result = await fetchApi<
          LibraryBookResult[] | { data?: LibraryBookResult[] }
        >(`/books/search?${searchParams.toString()}`);
        setBooks(Array.isArray(result) ? result : result?.data || []);
      } catch (error) {
        console.error("Error connecting to backend search:", error);
      } finally {
        setLoading(false);
      }
    }, 300);

    return () => clearTimeout(delayDebounceFn);
  }, [titleQuery, authorQuery, selectedAuthor, selectedGenre, fromYear, selectedLanguage, isbnQuery]);

  return (
    <div className="mx-auto w-full max-w-4xl min-w-0 space-y-6 bg-transparent p-4 text-ink sm:p-6">
      <div className="space-y-1">
        <h1 className="font-serif text-2xl font-semibold tracking-tight md:text-3xl">
          Find your next book
        </h1>
        <p className="text-sm text-ink-soft">
          Search by title, author, ISBN, or browse by category.
        </p>
      </div>

      <BookSearchBox variant="page" />

      <div className="space-y-4 pt-2">
        <h2 className="text-lg font-semibold tracking-tight md:text-xl">
          Browse by
        </h2>

        <div className="divide-y divide-line overflow-hidden rounded-2xl border border-line bg-surface shadow-sm">
          <AccordionItem
            id="title"
            label="Title"
            icon={Type}
            isActive={activeSection === "title"}
            onToggle={() => toggleSection("title")}
          >
            <div className="space-y-3 p-4 sm:p-5">
              <div className="relative w-full">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-muted">
                  <Type className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  value={titleQuery}
                  onChange={(e) => setTitleQuery(e.target.value)}
                  placeholder="Search by book title..."
                  aria-label="Book title"
                  className="field min-h-11 pl-10"
                />
              </div>
            </div>
          </AccordionItem>

          <AccordionItem
            id="author"
            label="Author"
            icon={PenTool}
            isActive={activeSection === "author"}
            onToggle={() => toggleSection("author")}
          >
            <div className="space-y-4 p-4 sm:p-5">
              <div className="relative w-full">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-muted">
                  <PenTool className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  value={authorQuery}
                  onChange={(e) => {
                    setAuthorQuery(e.target.value);
                    setSelectedAuthor("");
                  }}
                  placeholder="Search by author name..."
                  aria-label="Author name"
                  className="field min-h-11 pl-10"
                />
              </div>

              <div className="space-y-2">
                <span className="meta">Popular Authors</span>
                <div className="flex flex-wrap gap-2">
                  {popularAuthors.map((author) => (
                    <button
                      key={author}
                      type="button"
                      aria-pressed={selectedAuthor === author}
                      onClick={() => {
                        setSelectedAuthor(selectedAuthor === author ? "" : author);
                        setAuthorQuery("");
                      }}
                      className={`min-h-10 cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                        selectedAuthor === author
                          ? "border-accent bg-accent text-on-accent"
                          : "border-line bg-subtle text-ink-soft hover:text-ink"
                      }`}
                    >
                      {author}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </AccordionItem>

          <AccordionItem
            id="genre"
            label="Genre"
            icon={Tag}
            isActive={activeSection === "genre"}
            onToggle={() => toggleSection("genre")}
          >
            <div className="p-4 sm:p-5">
              <div className="flex flex-wrap gap-2">
                {genres.map((genre) => (
                  <button
                    key={genre}
                    type="button"
                    aria-pressed={selectedGenre === genre}
                    onClick={() => setSelectedGenre(selectedGenre === genre ? "" : genre)}
                    className={`min-h-10 cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                      selectedGenre === genre
                        ? "border-accent bg-accent text-on-accent"
                        : "border-line bg-subtle text-ink-soft hover:text-ink"
                    }`}
                  >
                    {genre}
                  </button>
                ))}
              </div>
            </div>
          </AccordionItem>

          <AccordionItem
            id="release"
            label="Release Date"
            icon={Calendar}
            isActive={activeSection === "release"}
            onToggle={() => toggleSection("release")}
          >
            <div className="space-y-4 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label htmlFor="year-from" className="meta">
                    From
                  </label>
                  <input
                    id="year-from"
                    type="number"
                    value={fromYear}
                    onChange={(e) => setFromYear(e.target.value)}
                    className="field min-h-11"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="year-to" className="meta">
                    To
                  </label>
                  <input
                    id="year-to"
                    type="number"
                    value={toYear}
                    onChange={(e) => setToYear(e.target.value)}
                    className="field min-h-11"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <span className="meta">Quick Select</span>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {quickSelectEras.map((era) => (
                    <button
                      key={era.label}
                      type="button"
                      onClick={() => {
                        if (era.label === "Classic") {
                          setFromYear("1800");
                          setToYear("1949");
                        } else if (era.label === "Recent") {
                          setFromYear("2016");
                          setToYear("2026");
                        }
                      }}
                      className="flex min-h-12 cursor-pointer flex-col items-start rounded-xl border border-line bg-subtle p-3 text-left transition-colors hover:border-accent"
                    >
                      <span className="text-sm font-semibold text-ink">
                        {era.label}
                      </span>
                      <span className="text-xs text-muted">{era.sub}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </AccordionItem>

          <AccordionItem
            id="language"
            label="Language"
            icon={Globe}
            isActive={activeSection === "language"}
            onToggle={() => toggleSection("language")}
          >
            <div className="p-4 sm:p-5">
              <div className="flex flex-wrap gap-2">
                {languages.map((lang) => (
                  <button
                    key={lang}
                    type="button"
                    aria-pressed={selectedLanguage === lang}
                    onClick={() => setSelectedLanguage(selectedLanguage === lang ? "" : lang)}
                    className={`min-h-10 cursor-pointer rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                      selectedLanguage === lang
                        ? "border-accent bg-accent text-on-accent"
                        : "border-line bg-subtle text-ink-soft hover:text-ink"
                    }`}
                  >
                    {lang}
                  </button>
                ))}
              </div>
            </div>
          </AccordionItem>

          <AccordionItem
            id="isbn"
            label="ISBN"
            icon={Hash}
            isActive={activeSection === "isbn"}
            onToggle={() => toggleSection("isbn")}
          >
            <div className="space-y-3 p-4 sm:p-5">
              <div className="relative w-full">
                <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-muted">
                  <Hash className="h-4 w-4" />
                </div>
                <input
                  type="text"
                  value={isbnQuery}
                  onChange={(e) => setIsbnQuery(e.target.value)}
                  placeholder="Enter ISBN-10 or ISBN-13..."
                  aria-label="ISBN"
                  className="field min-h-11 pl-10"
                />
              </div>
            </div>
          </AccordionItem>
        </div>
      </div>

      {hasActiveQuery && (
        <div className="space-y-3 pt-4">
          <h3 className="text-lg font-semibold tracking-tight md:text-xl">
            Results{loading ? "" : ` (${books.length})`}
          </h3>
          {loading ? (
            <div
              className="grid grid-cols-1 gap-4 md:grid-cols-2"
              aria-busy="true"
              aria-label="Loading results"
            >
              {[0, 1, 2, 3].map((i) => (
                <div
                  key={i}
                  className="flex gap-4 rounded-2xl border border-line bg-surface p-4"
                >
                  <div className="skeleton aspect-[2/3] w-20 shrink-0 sm:w-24" />
                  <div className="flex-1 space-y-3 pt-1">
                    <div className="skeleton h-5 w-3/4" />
                    <div className="skeleton h-4 w-1/2" />
                    <div className="skeleton h-9 w-40" />
                  </div>
                </div>
              ))}
            </div>
          ) : books.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
              <p className="font-serif text-lg font-medium">No books found</p>
              <p className="mx-auto mt-1 max-w-sm text-sm text-ink-soft">
                Try fewer filters, check the spelling, or search by ISBN. You
                can also look up a title in the search bar above.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {books.map((book, index) => (
                <BookResultCard key={book.id} book={book} priority={index < 4} />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
