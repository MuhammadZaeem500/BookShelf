import { ReviewsService } from './reviews.service';

describe('ReviewsService.getPopularBooks', () => {
  const prisma = {
    userBook: { findMany: jest.fn() },
    review: { findMany: jest.fn(), groupBy: jest.fn() },
    book: { findMany: jest.fn() },
  };
  let service: ReviewsService;

  beforeEach(() => {
    jest.resetAllMocks();
    prisma.review.findMany.mockResolvedValue([]);
    prisma.review.groupBy.mockResolvedValue([]);
    prisma.book.findMany.mockResolvedValue([]);
    service = new ReviewsService(prisma as any, {} as any, {} as any);
  });

  it('does not count books that were only saved to a Want to Read list', async () => {
    prisma.userBook.findMany.mockResolvedValue([]);

    await service.getPopularBooks();

    const { where } = prisma.userBook.findMany.mock.calls[0][0];
    expect(where.status).toEqual({ not: 'WANT_TO_READ' });
  });

  it('ranks finished books above books that are being read', async () => {
    prisma.userBook.findMany.mockResolvedValue([
      { bookId: 'reading', userId: 'u1', status: 'READING' },
      { bookId: 'done', userId: 'u2', status: 'READ' },
    ]);
    prisma.book.findMany.mockResolvedValue([
      { id: 'reading', title: 'Being read', author: 'A' },
      { id: 'done', title: 'Finished', author: 'B' },
    ]);

    const result = await service.getPopularBooks();

    expect(result.map((book) => book.id)).toEqual(['done', 'reading']);
  });
});
