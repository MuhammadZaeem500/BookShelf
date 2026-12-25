import { config } from 'dotenv';
import { mkdirSync, writeFileSync } from 'fs';
import { join } from 'path';
import { Prisma, PrismaClient, ReadingStatus } from '@prisma/client';
import {
  CleanupBook,
  CleanupPlan,
  DuplicateGroup,
  planCleanup,
} from '../books/book-cleanup';

config({ quiet: true });

const prisma = new PrismaClient();

function fail(message: string): never {
  console.error(message);
  process.exit(1);
}

function parseArgs(args: string[]) {
  const opts = { commit: false, includeInUse: false };
  for (const arg of args) {
    if (arg === '--commit') opts.commit = true;
    else if (arg === '--include-in-use') opts.includeInUse = true;
    else fail(`Unknown option: ${arg}`);
  }
  return opts;
}

const label = (book: CleanupBook) => `"${book.title}" by ${book.author}`;

const STATUS_RANK: Record<ReadingStatus, number> = {
  WANT_TO_READ: 1,
  READING: 2,
  READ: 3,
};

const reviewScore = (r: { content: string | null; rating: number | null }) =>
  (r.content?.trim() ? 2 : 0) + (r.rating !== null ? 1 : 0);

async function mergeGroup({ survivor, duplicates, inherit }: DuplicateGroup) {
  await prisma.$transaction(
    async (tx) => {
      for (const dup of duplicates) {
        const entries = await tx.userBook.findMany({
          where: { bookId: dup.id },
        });
        for (const entry of entries) {
          const existing = await tx.userBook.findUnique({
            where: {
              userId_bookId: { userId: entry.userId, bookId: survivor.id },
            },
          });
          if (existing) {
            const entryWins =
              STATUS_RANK[entry.status] > STATUS_RANK[existing.status] ||
              (STATUS_RANK[entry.status] === STATUS_RANK[existing.status] &&
                entry.updatedAt > existing.updatedAt);
            if (!entryWins) continue;
            await tx.userBook.delete({ where: { id: existing.id } });
          }
          await tx.userBook.update({
            where: { id: entry.id },
            data: { bookId: survivor.id },
          });
        }

        const reviews = await tx.review.findMany({ where: { bookId: dup.id } });
        for (const review of reviews) {
          const existing = await tx.review.findUnique({
            where: {
              userId_bookId: { userId: review.userId, bookId: survivor.id },
            },
          });
          if (existing) {
            const reviewWins =
              reviewScore(review) > reviewScore(existing) ||
              (reviewScore(review) === reviewScore(existing) &&
                review.updatedAt > existing.updatedAt);
            if (!reviewWins) continue;
            await tx.review.delete({ where: { id: existing.id } });
          }
          await tx.review.update({
            where: { id: review.id },
            data: { bookId: survivor.id },
          });
        }

        const favoriteEntries = await tx.userBook.findMany({ where: { bookId: dup.id, isFavorite: true } });
        for (const entry of favoriteEntries) {
          const existing = await tx.userBook.findUnique({ where: { userId_bookId: { userId: entry.userId, bookId: survivor.id } } });
          if (existing) {
            if (!existing.isFavorite) await tx.userBook.update({ where: { id: existing.id }, data: { isFavorite: true } });
            continue;
          }
          await tx.userBook.update({ where: { id: entry.id }, data: { bookId: survivor.id } });
        }

        await tx.book.delete({ where: { id: dup.id } });
      }

      if (Object.keys(inherit).length > 0) {
        await tx.book.update({
          where: { id: survivor.id },
          data: inherit,
        });
      }
    },
    { timeout: 60_000 },
  );
}

async function writeBackup(plan: CleanupPlan): Promise<string> {
  const ids = new Set<string>();
  for (const group of plan.groups) {
    ids.add(group.survivor.id);
    group.duplicates.forEach((copy) => ids.add(copy.id));
  }
  plan.remove.forEach((book) => ids.add(book.id));
  const bookIds = [...ids];

  const [books, userBooks, reviews] = await Promise.all([
    prisma.book.findMany({ where: { id: { in: bookIds } } }),
    prisma.userBook.findMany({ where: { bookId: { in: bookIds } } }),
    prisma.review.findMany({ where: { bookId: { in: bookIds } } }),
  ]);

  const dir = join(process.cwd(), 'backups');
  mkdirSync(dir, { recursive: true });
  const file = join(
    dir,
    `books-cleanup-${new Date().toISOString().replace(/[:.]/g, '-')}.json`,
  );
  writeFileSync(
    file,
    JSON.stringify({ books, userBooks, reviews }, null, 2),
  );
  return file;
}

function printList(title: string, lines: string[]) {
  if (lines.length === 0) return;
  console.log(`\n${title}`);
  lines.slice(0, 25).forEach((line) => console.log(`  - ${line}`));
  if (lines.length > 25) console.log(`  ... and ${lines.length - 25} more`);
}

function printPlan(plan: CleanupPlan, includeInUse: boolean) {
  const copies = plan.groups.reduce((n, g) => n + g.duplicates.length, 0);

  console.log('\nSummary');
  console.log(`  duplicate groups:                 ${plan.groups.length}`);
  console.log(`  duplicate copies to merge away:   ${copies}`);
  console.log(`  books without a cover to delete:  ${plan.remove.length}`);
  console.log(
    `  no cover but in use (kept):       ${plan.keptWithoutCover.length}`,
  );

  printList(
    'Duplicates (the first copy is kept):',
    plan.groups.map((g) => {
      const moved = g.duplicates.reduce((n, d) => n + d.usage, 0);
      return (
        `${label(g.survivor)}: merge ${g.duplicates.length} copy/copies` +
        (moved ? `, moving ${moved} shelf entries/reviews` : '')
      );
    }),
  );
  printList(
    'Without a cover, will be deleted:',
    plan.remove.map(
      (b) =>
        label(b) +
        (b.usage > 0
          ? `  (also deletes ${b.usage} reader entries/reviews)`
          : ''),
    ),
  );
  printList(
    'Without a cover but kept, because readers have them' +
      (includeInUse ? ':' : ' (use --include-in-use to delete them too):'),
    plan.keptWithoutCover.map(
      (b) => `${label(b)} (${b.usage} entries/reviews)`,
    ),
  );
}

async function loadBooks(): Promise<CleanupBook[]> {
  const rows = await prisma.book.findMany({
    include: {
      _count: {
        select: { userBooks: true, reviews: true },
      },
    },
  });
  return rows.map((row) => ({
    id: row.id,
    isbn: row.isbn,
    googleId: row.googleId,
    title: row.title,
    author: row.author,
    genre: row.genre,
    language: row.language,
    description: row.description,
    releaseDate: row.releaseDate,
    coverImage: row.coverImage,
    pageCount: row.pageCount,
    createdAt: row.createdAt,
    usage: row._count.userBooks + row._count.reviews,
  }));
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));

  console.log(
    opts.commit
      ? "COMMIT mode: changes will be written to the configured database"
      : 'DRY RUN: nothing will be changed (add --commit to apply).',
  );

  const books = await loadBooks();
  console.log(`Checked ${books.length} books.`);

  const plan = planCleanup(books, opts.includeInUse);
  printPlan(plan, opts.includeInUse);

  if (plan.groups.length === 0 && plan.remove.length === 0) {
    console.log('\nNothing to clean up.');
    return;
  }
  if (!opts.commit) {
    console.log('\nDry run only. Re-run with --commit to apply these changes.');
    return;
  }

  const backup = await writeBackup(plan);
  console.log(`\nBackup written to ${backup}`);

  const failed = new Set<string>();
  let merged = 0;
  for (const group of plan.groups) {
    try {
      await mergeGroup(group);
      merged += group.duplicates.length;
    } catch (error) {
      failed.add(group.survivor.id);
      console.error(
        `Could not merge ${label(group.survivor)}: ${
          error instanceof Error ? error.message : error
        }`,
      );
    }
  }

  const removeIds = plan.remove
    .map((book) => book.id)
    .filter((id) => !failed.has(id));
  const removed = await prisma.book.deleteMany({
    where: {
      id: { in: removeIds },
      ...(opts.includeInUse
        ? {}
        : {
            userBooks: { none: {} },
            reviews: { none: {} },
          }),
    },
  });

  console.log(
    `\nDone: merged ${merged} duplicate copies, deleted ${removed.count} books without a cover.`,
  );
  if (failed.size > 0) {
    console.error(`${failed.size} duplicate group(s) failed; see above.`);
    process.exitCode = 1;
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
