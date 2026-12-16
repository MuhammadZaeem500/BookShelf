import {
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { BooksService } from './books.service';
import { RATING_ERROR } from '../reviews/rating';

// Library and shelf mutations: adding books to a shelf, progress, favorites
// and removal. Runs against mocks, with no database, Redis or notifications.

const ReadingStatus = {
  WANT_TO_READ: 'WANT_TO_READ',
  READING: 'READING',
  READ: 'READ',
} as const;

const makePrisma = () => ({
  book: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  userBook: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    upsert: jest.fn(),
    delete: jest.fn(),
  },
  review: {
    upsert: jest.fn(),
    deleteMany: jest.fn(),
  },
  userSettings: { findUnique: jest.fn() },
  $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
});

const book = (overrides: Record<string, unknown> = {}) => ({
  id: 'b1',
  title: 'Dune',
  author: 'Frank Herbert',
  isbn: null,
  coverImage: 'https://example.com/dune.jpg',
  genre: 'Sci-Fi',
  pageCount: 412,
  ...overrides,
});

const buildService = () => {
  const prisma = makePrisma();
  const activityFeed = {
    logActivity: jest.fn().mockResolvedValue(undefined),
  };
  const notifications = { bookStatus: jest.fn() };
  const jobsQueue = { add: jest.fn().mockResolvedValue(undefined) };
  const service = new BooksService(
    prisma as any,
    activityFeed as any,
    notifications as any,
    jobsQueue as any,
  );
  return { service, prisma, activityFeed, notifications, jobsQueue };
};

describe('BooksService library mutations', () => {
  let ctx: ReturnType<typeof buildService>;

  beforeEach(() => {
    ctx = buildService();
    // Defaults: the book exists and the reader has no entry for it yet
    ctx.prisma.book.findUnique.mockResolvedValue(book());
    ctx.prisma.userBook.findUnique.mockResolvedValue(null);
    ctx.prisma.userBook.upsert.mockImplementation(async ({ create, update }) => ({
      ...create,
      ...update,
      book: book(),
    }));
    ctx.prisma.userSettings.findUnique.mockResolvedValue(null);
  });

  describe('adding a book to a shelf', () => {
    it('adds an existing book to Want to Read by id', async () => {
      await ctx.service.addBookToUser('me', {
        bookId: 'b1',
        status: ReadingStatus.WANT_TO_READ as any,
      });

      const args = ctx.prisma.userBook.upsert.mock.calls[0][0];
      expect(args.where).toEqual({ userId_bookId: { userId: 'me', bookId: 'b1' } });
      expect(args.create).toEqual(
        expect.objectContaining({ userId: 'me', bookId: 'b1', status: 'WANT_TO_READ' }),
      );
      expect(ctx.prisma.book.create).not.toHaveBeenCalled();
    });

    it('marks a book as Currently Reading and starts the clock', async () => {
      await ctx.service.addBookToUser('me', {
        bookId: 'b1',
        status: ReadingStatus.READING as any,
      });

      const { create } = ctx.prisma.userBook.upsert.mock.calls[0][0];
      expect(create.status).toBe('READING');
      expect(create.startedAt).toBeInstanceOf(Date);
    });

    it('marks a book as Finished, fills progress from the page count and sets 100%', async () => {
      await ctx.service.addBookToUser('me', {
        bookId: 'b1',
        status: ReadingStatus.READ as any,
      });

      const { update } = ctx.prisma.userBook.upsert.mock.calls[0][0];
      expect(update).toEqual(
        expect.objectContaining({
          status: 'READ',
          pagesRead: 412,
          percentage: 100,
          finishedAt: expect.any(Date),
        }),
      );
    });

    it('restarting a finished book resets progress so it is not shown as 100% done', async () => {
      ctx.prisma.userBook.findUnique.mockResolvedValue({
        status: 'READ',
        finishedAt: new Date('2025-01-01T12:00:00.000Z'),
        startedAt: new Date('2024-12-01T12:00:00.000Z'),
      });

      await ctx.service.addBookToUser('me', {
        bookId: 'b1',
        status: ReadingStatus.READING as any,
      });

      const { update } = ctx.prisma.userBook.upsert.mock.calls[0][0];
      expect(update).toEqual(
        expect.objectContaining({ status: 'READING', pagesRead: 0, percentage: 0 }),
      );
      expect(update.finishedAt).toBeNull();
    });

    it('keeps the original "date read" when a finished book is added again', async () => {
      const originalFinish = new Date('2024-06-01T12:00:00.000Z');
      ctx.prisma.userBook.findUnique.mockResolvedValue({
        status: 'READ',
        finishedAt: originalFinish,
      });

      await ctx.service.addBookToUser('me', {
        bookId: 'b1',
        status: ReadingStatus.READ as any,
      });

      expect(ctx.prisma.userBook.upsert.mock.calls[0][0].update.finishedAt).toEqual(
        originalFinish,
      );
    });

    it('re-adding a book already on the shelf updates the same row and does not duplicate the book', async () => {
      ctx.prisma.book.findFirst.mockResolvedValue(book());
      ctx.prisma.userBook.findUnique.mockResolvedValue({ status: 'WANT_TO_READ' });

      await ctx.service.addBookToUser('me', {
        title: 'Dune',
        author: 'Frank Herbert',
        status: ReadingStatus.READING as any,
      });

      expect(ctx.prisma.book.create).not.toHaveBeenCalled();
      expect(ctx.prisma.userBook.upsert.mock.calls[0][0].where).toEqual({
        userId_bookId: { userId: 'me', bookId: 'b1' },
      });
    });

    it('matches an existing book by title and author without case sensitivity', async () => {
      ctx.prisma.book.findFirst.mockResolvedValue(book());

      await ctx.service.addBookToUser('me', {
        title: '  dune ',
        author: 'FRANK HERBERT',
        status: ReadingStatus.WANT_TO_READ as any,
      });

      const where = ctx.prisma.book.findFirst.mock.calls[0][0].where;
      expect(where.title).toEqual({ equals: 'dune', mode: 'insensitive' });
      expect(where.author).toEqual({ equals: 'FRANK HERBERT', mode: 'insensitive' });
      expect(ctx.prisma.book.create).not.toHaveBeenCalled();
    });

    it('creates a new catalogue book when nothing matches, and queues its enrichment job', async () => {
      ctx.prisma.book.findFirst.mockResolvedValue(null);
      ctx.prisma.book.create.mockResolvedValue(book({ id: 'new-1' }));

      await ctx.service.addBookToUser('me', {
        title: 'A New Book',
        author: 'New Author',
        status: ReadingStatus.WANT_TO_READ as any,
      });

      expect(ctx.prisma.book.create).toHaveBeenCalledTimes(1);
      expect(ctx.jobsQueue.add).toHaveBeenCalledWith(
        'book-created',
        expect.objectContaining({ bookId: 'new-1', userId: 'me' }),
        expect.any(Object),
      );
    });

    it('logs activity and notifies only when the status actually changes', async () => {
      ctx.prisma.userBook.findUnique.mockResolvedValue({ status: 'READING' });

      await ctx.service.addBookToUser('me', {
        bookId: 'b1',
        status: ReadingStatus.READING as any,
      });

      expect(ctx.activityFeed.logActivity).not.toHaveBeenCalled();
      expect(ctx.notifications.bookStatus).not.toHaveBeenCalled();
    });

    it('uses the reader default status when no status is given', async () => {
      ctx.prisma.userSettings.findUnique.mockResolvedValue({
        defaultStatus: 'READING',
      });

      await ctx.service.addBookToUser('me', { bookId: 'b1' });

      expect(ctx.prisma.userBook.upsert.mock.calls[0][0].create.status).toBe('READING');
    });
  });

  describe('invalid and duplicate input', () => {
    it('rejects an unknown reading status', async () => {
      await expect(
        ctx.service.addBookToUser('me', { bookId: 'b1', status: 'PAUSED' as any }),
      ).rejects.toThrow(new BadRequestException('Invalid reading status.'));
      expect(ctx.prisma.userBook.upsert).not.toHaveBeenCalled();
    });

    it('returns 404 for a book id that does not exist, and writes nothing', async () => {
      ctx.prisma.book.findUnique.mockResolvedValue(null);

      await expect(
        ctx.service.addBookToUser('me', { bookId: 'ghost', status: ReadingStatus.READ as any }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(ctx.prisma.userBook.upsert).not.toHaveBeenCalled();
    });

    it('requires both title and author when there is no book id', async () => {
      await expect(
        ctx.service.addBookToUser('me', { title: 'Only a title' }),
      ).rejects.toThrow(new BadRequestException('Title and author are required.'));
      await expect(
        ctx.service.addBookToUser('me', { title: '   ', author: 'x' }),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(ctx.prisma.book.findFirst).not.toHaveBeenCalled();
    });

    it.each([0, 3.25, 5.5, 7, -1])('rejects the rating %p', async (rating) => {
      await expect(
        ctx.service.addBookToUser('me', { bookId: 'b1', rating }),
      ).rejects.toThrow(new BadRequestException(RATING_ERROR));
    });

    it.each([0.5, 3.5, 5])('accepts the rating %p', async (rating) => {
      await ctx.service.addBookToUser('me', { bookId: 'b1', rating });
      expect(ctx.prisma.review.upsert.mock.calls[0][0].update.rating).toBe(rating);
    });

    it('rejects a review longer than 500 characters', async () => {
      await expect(
        ctx.service.addBookToUser('me', { bookId: 'b1', review: 'x'.repeat(501) }),
      ).rejects.toThrow(new BadRequestException('Review must be 500 characters or fewer.'));
    });

    it.each([0, 1.5, 10001, NaN])('rejects the page count %p', async (pageCount) => {
      await expect(
        ctx.service.addBookToUser('me', {
          title: 'T',
          author: 'A',
          pageCount,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('rejects a "date read" in the future', async () => {
      const future = new Date(Date.now() + 10 * 24 * 60 * 60 * 1000)
        .toISOString()
        .slice(0, 10);

      await expect(
        ctx.service.addBookToUser('me', {
          bookId: 'b1',
          status: ReadingStatus.READ as any,
          finishedAt: future,
        }),
      ).rejects.toThrow(new BadRequestException("Date read can't be in the future."));
    });

    it('rejects a malformed "date read"', async () => {
      await expect(
        ctx.service.addBookToUser('me', {
          bookId: 'b1',
          status: ReadingStatus.READ as any,
          finishedAt: 'not-a-date',
        }),
      ).rejects.toThrow(new BadRequestException('Invalid date read.'));
    });
  });

  describe('favorites', () => {
    it('pins a favorite, and pinning it twice is not an error', async () => {
      await ctx.service.setFavorite('me', 'b1', true);
      await ctx.service.setFavorite('me', 'b1', true);

      expect(ctx.prisma.userBook.upsert).toHaveBeenCalledTimes(2);
      expect(ctx.prisma.userBook.upsert.mock.calls[0][0].update).toEqual({
        isFavorite: true,
      });
    });

    it('unpins a favorite without removing the shelf entry', async () => {
      await ctx.service.setFavorite('me', 'b1', false);
      expect(ctx.prisma.userBook.upsert.mock.calls[0][0].update).toEqual({
        isFavorite: false,
      });
      expect(ctx.prisma.userBook.delete).not.toHaveBeenCalled();
    });

    it('returns 404 when favoriting a book that does not exist', async () => {
      ctx.prisma.book.findUnique.mockResolvedValue(null);
      await expect(ctx.service.setFavorite('me', 'ghost', true)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(ctx.prisma.userBook.upsert).not.toHaveBeenCalled();
    });

    it('filters the shelf by favorite without touching other readers', async () => {
      await ctx.service.getUserBooks('me', { favorite: true });
      const where = ctx.prisma.userBook.findMany.mock.calls[0][0].where;
      expect(where).toEqual({ userId: 'me', isFavorite: true });
    });
  });

  describe('removing a book from the library', () => {
    it('removes the entry and this reader\'s review together', async () => {
      ctx.prisma.userBook.findFirst.mockResolvedValue({ id: 'ub-1' });
      ctx.prisma.userBook.delete.mockResolvedValue({ id: 'ub-1' });
      ctx.prisma.review.deleteMany.mockResolvedValue({ count: 1 });

      await ctx.service.removeUserBook('me', 'b1');

      expect(ctx.prisma.userBook.delete).toHaveBeenCalledWith({ where: { id: 'ub-1' } });
      expect(ctx.prisma.review.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'me', bookId: 'b1' },
      });
      expect(ctx.prisma.$transaction).toHaveBeenCalledTimes(1);
    });

    it("searches only this reader's entries", async () => {
      ctx.prisma.userBook.findFirst.mockResolvedValue(null);

      await expect(ctx.service.removeUserBook('me', 'b1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(ctx.prisma.userBook.findFirst).toHaveBeenCalledWith({
        where: { userId: 'me', bookId: 'b1' },
      });
      expect(ctx.prisma.userBook.delete).not.toHaveBeenCalled();
      expect(ctx.prisma.review.deleteMany).not.toHaveBeenCalled();
    });
  });
});
