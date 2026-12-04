/**
 * Imports books from the Penguin Random House API into the Book table.
 * Dry run by default: nothing is written unless --commit is passed.
 *
 *   npm run import:prh -- --cat=/fantasy --limit=100
 *   npm run import:prh -- --cat=/fantasy --limit=100 --commit
 *
 * Options
 *   --limit=N     distinct books to look at (default 100, max 2000)
 *   --cat=/uri    PRH category URI, e.g. /fantasy
 *   --format=A,B  format families (default Paperback,Hardcover)
 *   --param=k=v   extra PRH filter, repeatable (e.g. --param=minPrintScore=100000)
 *   --commit      write to the database
 *
 * New books are inserted. Books already in the database (same ISBN, or same
 * title + author) are never overwritten, but their empty cover / page count /
 * genre / release date / language fields are filled in.
 */
import { config } from 'dotenv';
import { Prisma, PrismaClient } from '@prisma/client';
import { bookKey, MappedPrhBook, mapPrhTitle } from '../books/prh.mapper';

config({ quiet: true });

const prisma = new PrismaClient();

const BASE_URL =
  'https://api.penguinrandomhouse.com/resources/v2/title/domains/PRH.US/titles';
const PAGE_SIZE = 50;
const PAUSE_MS = 400; // be gentle with the API
const MAX_LIMIT = 2000;
const MAX_REQUESTS = 100;
// Managed by the script. (PRH treats rows=0 as "return everything".)
const RESERVED_PARAMS = new Set(['api_key', 'start', 'rows']);

interface Options {
  limit: number;
  cat?: string;
  formats: string[];
  params: Array<[string, string]>;
  commit: boolean;
}

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function parseArgs(args: string[]): Options {
  const opts: Options = {
    limit: 100,
    formats: ['Paperback', 'Hardcover'],
    params: [],
    commit: false,
  };

  for (const arg of args) {
    if (arg === '--commit') {
      opts.commit = true;
    } else if (arg.startsWith('--limit=')) {
      opts.limit = Number(arg.slice(8));
    } else if (arg.startsWith('--cat=')) {
      opts.cat = arg.slice(6);
    } else if (arg.startsWith('--format=')) {
      opts.formats = arg
        .slice(9)
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
    } else if (arg.startsWith('--param=')) {
      const [key, ...rest] = arg.slice(8).split('=');
      if (!key || rest.length === 0) {
        fail(`Expected --param=key=value, got ${arg}`);
      }
      if (RESERVED_PARAMS.has(key)) {
        fail(`--param=${key} is managed by the script.`);
      }
      opts.params.push([key, rest.join('=')]);
    } else {
      fail(`Unknown option: ${arg}`);
    }
  }

  if (
    !Number.isInteger(opts.limit) ||
    opts.limit < 1 ||
    opts.limit > MAX_LIMIT
  ) {
    fail(`--limit must be a whole number from 1 to ${MAX_LIMIT}.`);
  }
  return opts;
}

function databaseHost(): string {
  try {
    return new URL(process.env.DATABASE_URL ?? '').host || 'unknown';
  } catch {
    return 'unknown';
  }
}

async function fetchPage(apiKey: string, opts: Options, start: number) {
  const params = new URLSearchParams({
    api_key: apiKey,
    start: String(start),
    rows: String(PAGE_SIZE),
    hideBooksWithNoCover: 'true',
    returnEmptyLists: 'true',
  });
  for (const format of opts.formats) params.append('formatFamily', format);
  if (opts.cat) params.set('catUri', opts.cat);
  for (const [key, value] of opts.params) params.append(key, value);

  const res = await fetch(`${BASE_URL}?${params}`, {
    headers: { Accept: 'application/json', 'User-Agent': 'BookShelf-App/1.0' },
    signal: AbortSignal.timeout(15000),
  });

  // Errors never include the URL, which contains the API key.
  if (res.status === 401 || res.status === 403) {
    // PRH explains the rejection in the body (e.g. an inactive key), so show a
    // short, key-redacted excerpt of it.
    const body = (await res.text().catch(() => ''))
      .split(apiKey)
      .join('[key]')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 300);
    throw new Error(
      `PRH rejected the request (HTTP ${res.status}). Check PRH_API_KEY.` +
        (body ? ` PRH said: ${body}` : ''),
    );
  }
  if (res.status === 429) {
    throw new Error(
      'PRH rate limit hit (HTTP 429). Wait, then use a lower --limit.',
    );
  }
  if (res.status === 404) return { titles: [] as unknown[], total: 0 };
  if (!res.ok) throw new Error(`PRH API error (HTTP ${res.status}).`);

  const json: any = await res.json();
  const titles = json?.data?.titles ?? json?.titles ?? [];
  return {
    titles: Array.isArray(titles) ? (titles as unknown[]) : [],
    total: Number(json?.recordCount ?? json?.data?.recordCount) || undefined,
  };
}

async function collectBooks(apiKey: string, opts: Options) {
  const books = new Map<string, MappedPrhBook>(); // keyed by title + author
  const isbns = new Set<string>();
  let scanned = 0;
  let duplicates = 0;
  let unusable = 0;
  let start = 0;
  let total: number | undefined;

  for (
    let request = 0;
    request < MAX_REQUESTS && books.size < opts.limit;
    request++
  ) {
    const page = await fetchPage(apiKey, opts, start);
    total ??= page.total;
    if (page.titles.length === 0) break;

    for (const item of page.titles) {
      scanned++;
      const book = mapPrhTitle(item);
      if (!book) {
        unusable++;
        continue;
      }
      const key = bookKey(book.title, book.author);
      if (books.has(key) || isbns.has(book.isbn)) {
        duplicates++; // another edition of a book we already have
        continue;
      }
      books.set(key, book);
      isbns.add(book.isbn);
      if (books.size >= opts.limit) break;
    }

    console.log(`  scanned ${scanned} titles, ${books.size} distinct books`);
    // Advance by what PRH actually returned: its maximum page size isn't
    // documented, so a short page does not mean we reached the end.
    start += page.titles.length;
    if (total && start >= total) break;
    await new Promise((resolve) => setTimeout(resolve, PAUSE_MS));
  }

  return { books: [...books.values()], scanned, duplicates, unusable };
}

const EXISTING_SELECT = {
  id: true,
  isbn: true,
  title: true,
  author: true,
  coverImage: true,
  pageCount: true,
  genre: true,
  releaseDate: true,
  language: true,
} satisfies Prisma.BookSelect;
type ExistingBook = Prisma.BookGetPayload<{ select: typeof EXISTING_SELECT }>;

// Decide, without touching the database, what would be inserted or filled in.
function planChanges(books: MappedPrhBook[], existing: ExistingBook[]) {
  const byIsbn = new Map<string, ExistingBook>();
  const byKey = new Map<string, ExistingBook>();
  for (const row of existing) {
    if (row.isbn) byIsbn.set(row.isbn, row);
    const key = bookKey(row.title, row.author);
    if (!byKey.has(key)) byKey.set(key, row);
  }

  const creates: Prisma.BookCreateManyInput[] = [];
  const updates: Array<{
    id: string;
    title: string;
    data: Prisma.BookUpdateInput;
  }> = [];
  let unchanged = 0;

  for (const book of books) {
    const match =
      byIsbn.get(book.isbn) ?? byKey.get(bookKey(book.title, book.author));

    if (!match) {
      creates.push({
        isbn: book.isbn,
        title: book.title,
        author: book.author,
        coverImage: book.coverImage,
        genre: book.genre,
        pageCount: book.pageCount,
        releaseDate: book.releaseDate,
        language: book.language,
      });
      continue;
    }

    // Existing data always wins; only empty fields are filled in.
    const data: Prisma.BookUpdateInput = {};
    if (!match.isbn) data.isbn = book.isbn;
    if (!match.coverImage) data.coverImage = book.coverImage;
    if (!match.pageCount && book.pageCount) data.pageCount = book.pageCount;
    if (!match.genre && book.genre) data.genre = book.genre;
    if (!match.releaseDate && book.releaseDate) {
      data.releaseDate = book.releaseDate;
    }
    if (!match.language && book.language) data.language = book.language;

    if (Object.keys(data).length > 0) {
      updates.push({ id: match.id, title: match.title, data });
    } else {
      unchanged++;
    }
  }

  return { creates, updates, unchanged };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const apiKey = process.env.PRH_API_KEY;
  if (!apiKey) fail('PRH_API_KEY is not set in bookshelf-backend/.env.');

  console.log(
    opts.commit
      ? `COMMIT mode: changes will be written to ${databaseHost()}`
      : 'DRY RUN: nothing will be written (add --commit to save).',
  );
  console.log(
    `Fetching up to ${opts.limit} books${opts.cat ? ` in ${opts.cat}` : ''}...`,
  );

  const { books, scanned, duplicates, unusable } = await collectBooks(
    apiKey,
    opts,
  );
  if (books.length === 0) {
    console.log('PRH returned no usable books for these filters.');
    return;
  }

  const existing = await prisma.book.findMany({ select: EXISTING_SELECT });
  const { creates, updates, unchanged } = planChanges(books, existing);

  console.log('\nSummary');
  console.log(`  titles scanned:           ${scanned}`);
  console.log(`  other editions skipped:   ${duplicates}`);
  console.log(`  unusable (no ISBN/title): ${unusable}`);
  console.log(`  new books to insert:      ${creates.length}`);
  console.log(`  existing books to fill:   ${updates.length}`);
  console.log(`  already complete:         ${unchanged}`);

  console.log('\nSample of new books:');
  for (const book of creates.slice(0, 10)) {
    console.log(
      `  - ${book.title} by ${book.author} | ${book.pageCount ?? '?'} pages | ${book.genre ?? 'no genre'}`,
    );
  }

  if (!opts.commit) {
    console.log('\nDry run only. Re-run with --commit to save these changes.');
    return;
  }

  // skipDuplicates guards the unique ISBN column against a concurrent insert
  const created = creates.length
    ? await prisma.book.createMany({ data: creates, skipDuplicates: true })
    : { count: 0 };

  let filled = 0;
  for (const update of updates) {
    await prisma.book.update({ where: { id: update.id }, data: update.data });
    filled++;
  }
  console.log(`\nSaved: ${created.count} inserted, ${filled} updated.`);
}

main()
  .catch((error) => {
    // Print only the message: stack traces and URLs could expose the API key.
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
