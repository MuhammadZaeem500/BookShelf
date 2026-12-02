import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';

describe('UsersService people search and follow', () => {
  const prisma = {
    user: { findMany: jest.fn(), findUnique: jest.fn() },
    friendship: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      upsert: jest.fn(),
    },
    book: { findUnique: jest.fn() },
    favoriteBook: {
      findMany: jest.fn(),
      upsert: jest.fn(),
      deleteMany: jest.fn(),
    },
  };
  const notifications = { notify: jest.fn() };
  let service: UsersService;

  beforeEach(() => {
    jest.resetAllMocks();
    service = new UsersService(prisma as any, notifications as any);
  });

  describe('searchUsers', () => {
    it('ignores queries shorter than 2 characters without hitting the database', async () => {
      expect(await service.searchUsers('me', ' a ')).toEqual([]);
      expect(await service.searchUsers('me', '')).toEqual([]);
      expect(prisma.user.findMany).not.toHaveBeenCalled();
    });

    it('marks who you follow and who follows you, and never exposes emails', async () => {
      prisma.user.findMany.mockResolvedValue([
        {
          id: 'u1',
          name: 'Ada Lovelace',
          username: 'ada',
          _count: { userBooks: 3 },
        },
        { id: 'u2', name: null, username: 'grace', _count: { userBooks: 0 } },
      ]);
      prisma.friendship.findMany.mockResolvedValue([
        { senderId: 'me', receiverId: 'u1' },
        { senderId: 'u2', receiverId: 'me' },
      ]);

      const result = await service.searchUsers('me', ' gr ');

      expect(result).toEqual([
        {
          id: 'u1',
          name: 'Ada Lovelace',
          username: 'ada',
          booksRead: 3,
          isFollowing: true,
          followsYou: false,
        },
        {
          id: 'u2',
          name: 'grace',
          username: 'grace',
          booksRead: 0,
          isFollowing: false,
          followsYou: true,
        },
      ]);

      const args = prisma.user.findMany.mock.calls[0][0];
      expect(args.where.id).toEqual({ not: 'me' });
      expect(args.where.isVerified).toBe(true);
      expect(args.select.email).toBeUndefined();
      expect(JSON.stringify(args.where.OR)).not.toContain('email');
    });

    it('skips the follow lookup when nobody matches', async () => {
      prisma.user.findMany.mockResolvedValue([]);
      expect(await service.searchUsers('me', 'nobody')).toEqual([]);
      expect(prisma.friendship.findMany).not.toHaveBeenCalled();
    });
  });

  describe('favorite books', () => {
    it('lists only the reader\'s pinned favorites, newest first', async () => {
      prisma.favoriteBook.findMany.mockResolvedValue([
        {
          book: {
            id: 'b1',
            title: 'Dune',
            author: 'Frank Herbert',
            coverImage: 'https://x/c.jpg',
            genre: 'Sci-Fi',
          },
        },
      ]);

      const result = await service.getFavoriteBooks('me');

      expect(result).toEqual([
        expect.objectContaining({
          id: 'b1',
          title: 'Dune',
          author: 'Frank Herbert',
          coverUrl: 'https://x/c.jpg',
          genre: 'Sci-Fi',
        }),
      ]);
      const args = prisma.favoriteBook.findMany.mock.calls[0][0];
      expect(args.where).toEqual({ userId: 'me' });
      expect(args.take).toBeUndefined();
    });

    it('rejects a missing bookId without touching the database', async () => {
      await expect(service.addFavoriteBook('me', '  ')).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(prisma.book.findUnique).not.toHaveBeenCalled();
    });

    it('returns 404 for a book that does not exist', async () => {
      prisma.book.findUnique.mockResolvedValue(null);
      await expect(service.addFavoriteBook('me', 'ghost')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.favoriteBook.upsert).not.toHaveBeenCalled();
    });

    it('adds a favorite, and adding it twice is not an error', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 'b1' });
      prisma.favoriteBook.upsert.mockResolvedValue({});

      expect(await service.addFavoriteBook('me', 'b1')).toEqual({
        success: true,
      });

      const args = prisma.favoriteBook.upsert.mock.calls[0][0];
      expect(args.where).toEqual({
        userId_bookId: { userId: 'me', bookId: 'b1' },
      });
      expect(args.update).toEqual({});
      expect(args.create).toEqual({ userId: 'me', bookId: 'b1' });
    });

    it('removes only this reader\'s favorite', async () => {
      prisma.favoriteBook.deleteMany.mockResolvedValue({ count: 1 });

      expect(await service.removeFavoriteBook('me', 'b1')).toEqual({
        success: true,
      });
      expect(prisma.favoriteBook.deleteMany).toHaveBeenCalledWith({
        where: { userId: 'me', bookId: 'b1' },
      });
    });
  });

  describe('followUser', () => {
    it('rejects following yourself', async () => {
      await expect(service.followUser('me', 'me')).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('returns 404 for a user that does not exist', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.followUser('me', 'ghost')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.friendship.upsert).not.toHaveBeenCalled();
    });

    it('notifies a newly followed user once, with spam protection', async () => {
      prisma.user.findUnique
        .mockResolvedValueOnce({ id: 'u1' }) // the person being followed
        .mockResolvedValueOnce({ name: 'Me', username: null, email: 'm@x.io' });
      prisma.friendship.findUnique.mockResolvedValue(null);
      prisma.friendship.upsert.mockResolvedValue({});

      await service.followUser('me', 'u1');

      expect(notifications.notify).toHaveBeenCalledWith(
        'u1',
        expect.objectContaining({
          type: 'follow',
          actorName: 'Me',
          dedupeMinutes: 60,
        }),
      );
    });
  });
});
