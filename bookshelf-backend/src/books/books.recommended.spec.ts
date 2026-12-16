import { BooksService } from './books.service';

describe('BooksService.getRecommendedBooks', () => {
  const prisma = {
    userBook: { findMany: jest.fn() },
    book: { findMany: jest.fn() },
    userSettings: { findUnique: jest.fn() },
  };
  let service: BooksService;

  const makeBooks = (count: number) =>
    Array.from({ length: count }, (_, i) => ({
      id: `b${i}`,
      title: `Title ${i}`,
      author: `Author ${i}`,
      genre: null,
    }));

  beforeEach(() => {
    jest.resetAllMocks();
    prisma.userBook.findMany.mockResolvedValue([]);
    prisma.book.findMany.mockResolvedValue(makeBooks(80));
    prisma.userSettings.findUnique.mockResolvedValue(null);
    service = new BooksService(prisma as any, {} as any, {} as any, {} as any);
  });

  it('returns 10 books by default (the homepage preview)', async () => {
    expect(await service.getRecommendedBooks('me')).toHaveLength(10);
  });

  it('returns as many as the Recommended page asks for, capped at 50', async () => {
    expect(await service.getRecommendedBooks('me', 30)).toHaveLength(30);
    expect(await service.getRecommendedBooks('me', 500)).toHaveLength(50);
  });

  it('falls back to 10 for a junk limit', async () => {
    expect(await service.getRecommendedBooks('me', 0)).toHaveLength(10);
    expect(await service.getRecommendedBooks('me', NaN)).toHaveLength(10);
  });

  it("never recommends a book already on the reader's shelves", async () => {
    prisma.userBook.findMany.mockResolvedValue([
      {
        bookId: 'shelved',
        status: 'WANT_TO_READ',
        book: { author: 'Someone', genre: null },
      },
    ]);

    await service.getRecommendedBooks('me');

    const { where } = prisma.book.findMany.mock.calls[0][0];
    expect(where.id.notIn).toEqual(['shelved']);
  });

  it('puts books by authors and genres the reader already reads first', async () => {
    prisma.userBook.findMany.mockResolvedValue([
      {
        bookId: 'read1',
        status: 'READ',
        book: { author: 'Frank Herbert', genre: 'Sci-Fi' },
      },
    ]);
    prisma.book.findMany.mockResolvedValue([
      { id: 'other', title: 'Other', author: 'Nobody', genre: 'Cooking' },
      { id: 'match', title: 'Match', author: 'frank herbert', genre: null },
    ]);

    const result = await service.getRecommendedBooks('me');

    expect(result.map((book: any) => book.id)).toEqual(['match', 'other']);
  });
});
