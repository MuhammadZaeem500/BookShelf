import { BadRequestException } from '@nestjs/common';
import { UsersService } from './users.service';

// Progress saves: sanity limits that stop a typo from swamping the weekly stats.
describe('UsersService.updateReadingProgress guardrails', () => {
  const prisma = {
    book: { findUnique: jest.fn() },
    userBook: { findUnique: jest.fn(), upsert: jest.fn() },
    activity: { create: jest.fn() },
  };
  let service: UsersService;

  beforeEach(() => {
    jest.resetAllMocks();
    prisma.book.findUnique.mockResolvedValue({ pageCount: null });
    prisma.userBook.findUnique.mockResolvedValue({ pagesRead: 10, status: 'READING' });
    prisma.userBook.upsert.mockResolvedValue({ book: { title: 'T', author: 'A' } });
    service = new UsersService(prisma as any, { notify: jest.fn() } as any);
  });

  it('rejects a page number no book has, before touching the database', async () => {
    await expect(
      service.updateReadingProgress('me', 'b1', 999999, undefined),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.userBook.upsert).not.toHaveBeenCalled();
  });

  it('asks for confirmation before a jump of more than 1000 pages in one save', async () => {
    await expect(
      service.updateReadingProgress('me', 'b1', 1500, undefined),
    ).rejects.toMatchObject({ response: { code: 'LARGE_PROGRESS_JUMP' } });
    expect(prisma.userBook.upsert).not.toHaveBeenCalled();
  });

  it('saves a large jump once the reader has confirmed it', async () => {
    await service.updateReadingProgress('me', 'b1', 1500, undefined, true);
    expect(prisma.userBook.upsert).toHaveBeenCalledTimes(1);
  });

  it('saves ordinary progress without a confirmation', async () => {
    await service.updateReadingProgress('me', 'b1', 40, undefined);
    expect(prisma.userBook.upsert).toHaveBeenCalledTimes(1);
  });
});
