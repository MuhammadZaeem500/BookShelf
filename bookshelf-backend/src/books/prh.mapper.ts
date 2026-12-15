// Pure helpers that turn a Penguin Random House "title" record into the shape
// this app stores. Shared by the live search suggestions and the bulk importer
// (src/prisma/import-prh.ts) so both read PRH data the same way.

export interface MappedPrhBook {
  isbn: string;
  title: string;
  author: string;
  coverImage: string;
  genre?: string;
  pageCount?: number;
  releaseDate?: Date;
  language?: string;
}

const COVER_BASE = 'https://images.penguinrandomhouse.com/cover';
const MAX_PAGES = 10000;

// PRH sends language as a short code; the app stores the full name.
const LANGUAGE_NAMES: Record<string, string> = {
  E: 'English',
  SP: 'Spanish',
};

function firstText(...values: unknown[]): string | undefined {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return undefined;
}

// PRH subjects look like "History - United States - 21St Century". Use the
// top-level subject; for fiction ("Fiction - Fantasy - General") the second
// part is the useful one.
function genreFrom(item: any): string | undefined {
  const subject = Array.isArray(item.subjects)
    ? item.subjects.find((s: any) => firstText(s?.description))
    : undefined;
  const raw = firstText(subject?.description, item.customSubjectCategory);
  if (!raw) return undefined;

  const parts = raw
    .split(' - ')
    .map((part) => part.trim())
    .filter(Boolean);
  if (parts.length === 0) return undefined;

  const isFiction = /fiction$/i.test(parts[0]);
  if (isFiction && parts[1] && parts[1].toLowerCase() !== 'general') {
    return parts[1];
  }
  return parts[0];
}

// The documented way to get a cover is the "icon" link on the record; fall
// back to the ISBN-based URL the API builds it from.
function coverFrom(item: any, isbn: string): string {
  const icon = Array.isArray(item._links)
    ? item._links.find(
        (link: any) => link?.rel === 'icon' && typeof link.href === 'string',
      )
    : undefined;
  const url: string = icon?.href ?? `${COVER_BASE}/${isbn}`;
  return url.replace(/^http:\/\//i, 'https://');
}

export function mapPrhTitle(item: any): MappedPrhBook | null {
  if (!item || typeof item !== 'object') return null;

  // ISBNs arrive as JSON numbers; keep them as strings.
  const isbn = String(item.isbn ?? '').trim();
  if (!/^\d{10,13}$/.test(isbn)) return null;

  const title = firstText(item.title, item.titleauth, item.subauth);
  if (!title) return null;

  const pages = Math.round(Number(item.pages));
  const dateText = firstText(item.onsale, item.onsaledate);
  const date = dateText ? new Date(dateText) : undefined;

  return {
    isbn,
    title,
    author: firstText(item.author) ?? 'Unknown Author',
    coverImage: coverFrom(item, isbn),
    genre: genreFrom(item),
    pageCount:
      Number.isFinite(pages) && pages >= 1 && pages <= MAX_PAGES
        ? pages
        : undefined,
    releaseDate:
      date && !Number.isNaN(date.getTime()) && date.getUTCFullYear() >= 1400
        ? date
        : undefined,
    language: LANGUAGE_NAMES[String(item.language ?? '').toUpperCase()],
  };
}

// Same book, different casing/spacing => same key. Used to avoid duplicate
// records when several editions (hardcover, paperback...) share a title.
export function bookKey(title: string, author: string): string {
  const norm = (value: string) =>
    value.trim().toLowerCase().replace(/\s+/g, ' ');
  return `${norm(title)}|${norm(author)}`;
}
