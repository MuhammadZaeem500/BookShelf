import { bookKey } from './prh.mapper';

export interface CleanupBook {
  id: string;
  isbn: string | null;
  googleId: string | null;
  title: string;
  author: string;
  genre: string | null;
  language: string | null;
  description: string | null;
  releaseDate: Date | null;
  coverImage: string | null;
  pageCount: number | null;
  createdAt: Date;
  usage: number;
}

const FILLABLE = [
  'isbn',
  'googleId',
  'coverImage',
  'pageCount',
  'genre',
  'language',
  'description',
  'releaseDate',
] as const;

export interface DuplicateGroup {
  survivor: CleanupBook;
  duplicates: CleanupBook[];
  inherit: Record<string, unknown>;
}

export interface CleanupPlan {
  groups: DuplicateGroup[];
  remove: CleanupBook[];
  keptWithoutCover: CleanupBook[];
}

export function hasCover(book: { coverImage: string | null }): boolean {
  return Boolean(book.coverImage?.trim());
}

function has(value: unknown): boolean {
  if (typeof value === 'string') return value.trim().length > 0;
  if (typeof value === 'number') return value > 0;
  return value !== null && value !== undefined;
}

function completeness(book: CleanupBook): number {
  return FILLABLE.filter((key) => has(book[key])).length;
}

function byPreference(a: CleanupBook, b: CleanupBook): number {
  return (
    b.usage - a.usage ||
    completeness(b) - completeness(a) ||
    a.createdAt.getTime() - b.createdAt.getTime() ||
    a.id.localeCompare(b.id)
  );
}

export function planCleanup(
  books: CleanupBook[],
  includeInUse = false,
): CleanupPlan {
  const byKey = new Map<string, CleanupBook[]>();
  for (const book of books) {
    const key = bookKey(book.title, book.author);
    const list = byKey.get(key);
    if (list) list.push(book);
    else byKey.set(key, [book]);
  }

  const groups: DuplicateGroup[] = [];
  const afterMerge: CleanupBook[] = [];

  for (const list of byKey.values()) {
    if (list.length === 1) {
      afterMerge.push(list[0]);
      continue;
    }

    const [survivor, ...duplicates] = [...list].sort(byPreference);
    const inherit: Record<string, unknown> = {};
    for (const key of FILLABLE) {
      if (has(survivor[key])) continue;
      const donor = duplicates.find((copy) => has(copy[key]));
      if (donor) inherit[key] = donor[key];
    }

    groups.push({ survivor, duplicates, inherit });
    afterMerge.push({
      ...survivor,
      ...inherit,
      usage: list.reduce((sum, copy) => sum + copy.usage, 0),
    });
  }

  const withoutCover = afterMerge.filter((book) => !hasCover(book));
  const remove = withoutCover.filter(
    (book) => includeInUse || book.usage === 0,
  );
  const keptWithoutCover = withoutCover.filter(
    (book) => !includeInUse && book.usage > 0,
  );

  return { groups, remove, keptWithoutCover };
}
