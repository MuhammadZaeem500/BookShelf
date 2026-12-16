import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UsersService } from './users.service';

describe('UsersService people search and follow', () => {
  const prisma = {
    user: { findMany: jest.fn(), findUnique: jest.fn() },
    friendship: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
      deleteMany: jest.fn(),
    },
    userSettings: { upsert: jest.fn(), findMany: jest.fn() },
    book: { findUnique: jest.fn() },
    // Favorites are UserBook rows with isFavorite set (no separate model)
    userBook: {
      findMany: jest.fn(),
      upsert: jest.fn(),
      updateMany: jest.fn(),
    },
  };
  const notifications = { notify: jest.fn() };
  let service: UsersService;

  beforeEach(() => {
    jest.resetAllMocks();
    prisma.userSettings.findMany.mockResolvedValue([]);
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
          settings: { publicProfile: true },
          _count: { userBooks: 3 },
        },
        {
          id: 'u2',
          name: null,
          username: 'grace',
          settings: { publicProfile: false },
          _count: { userBooks: 5 },
        },
      ]);
      // u2 is private; the viewer has no approved follow to it
      prisma.userSettings.findMany.mockResolvedValue([{ userId: 'u2' }]);
      prisma.friendship.findMany.mockResolvedValue([
        { senderId: 'me', receiverId: 'u1', status: 'ACCEPTED', kind: 'FOLLOW' },
        { senderId: 'u2', receiverId: 'me', status: 'ACCEPTED', kind: 'FOLLOW' },
      ]);

      const result = await service.searchUsers('me', ' gr ');

      expect(result).toEqual([
        {
          id: 'u1',
          name: 'Ada Lovelace',
          username: 'ada',
          booksRead: 3,
          isPrivate: false,
          isFollowing: true,
          isRequested: false,
          followsYou: false,
        },
        {
          id: 'u2',
          name: 'grace',
          username: 'grace',
          // Private and the viewer is not an approved follower: count hidden
          booksRead: null,
          isPrivate: true,
          isFollowing: false,
          isRequested: false,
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
    it("lists only the reader's pinned favorites, newest first", async () => {
      prisma.userBook.findMany.mockResolvedValue([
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
      const args = prisma.userBook.findMany.mock.calls[0][0];
      // Only pinned favorites, not every book on the shelf
      expect(args.where).toEqual({ userId: 'me', isFavorite: true });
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
      await expect(
        service.addFavoriteBook('me', 'ghost'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.userBook.upsert).not.toHaveBeenCalled();
    });

    it('adds a favorite, and adding it twice is not an error', async () => {
      prisma.book.findUnique.mockResolvedValue({ id: 'b1' });
      prisma.userBook.upsert.mockResolvedValue({});

      expect(await service.addFavoriteBook('me', 'b1')).toEqual({
        success: true,
      });

      const args = prisma.userBook.upsert.mock.calls[0][0];
      expect(args.where).toEqual({
        userId_bookId: { userId: 'me', bookId: 'b1' },
      });
      expect(args.update).toEqual({ isFavorite: true });
      expect(args.create).toEqual({
        userId: 'me',
        bookId: 'b1',
        isFavorite: true,
      });
    });

    it("unpins only this reader's favorite and keeps the shelf row", async () => {
      prisma.userBook.updateMany.mockResolvedValue({ count: 1 });

      expect(await service.removeFavoriteBook('me', 'b1')).toEqual({
        success: true,
      });
      expect(prisma.userBook.updateMany).toHaveBeenCalledWith({
        where: { userId: 'me', bookId: 'b1' },
        data: { isFavorite: false },
      });
    });
  });

  describe('unfollowUser', () => {
    it('removes only the caller\'s own follow of that user', async () => {
      prisma.friendship.deleteMany.mockResolvedValue({ count: 1 });

      expect(await service.unfollowUser('me', 'them')).toEqual({
        success: true,
        message: 'Unfollowed user them',
      });
      // Scoped to this direction: the other person's follow of me is untouched
      expect(prisma.friendship.deleteMany).toHaveBeenCalledWith({
        where: { senderId: 'me', receiverId: 'them' },
      });
    });

    it('is harmless when there is nothing to remove', async () => {
      prisma.friendship.deleteMany.mockResolvedValue({ count: 0 });
      await expect(service.unfollowUser('me', 'stranger')).resolves.toMatchObject({
        success: true,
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
      prisma.userSettings.upsert.mockResolvedValue({ publicProfile: true });
      prisma.friendship.findUnique.mockResolvedValue(null);
      prisma.friendship.upsert.mockResolvedValue({});

      const result = await service.followUser('me', 'u1');

      expect(result.status).toBe('ACCEPTED');
      expect(notifications.notify).toHaveBeenCalledWith(
        'u1',
        expect.objectContaining({
          type: 'follow',
          actorName: 'Me',
          action: 'started following you',
          dedupeMinutes: 60,
        }),
      );
    });

    it('sends a follow request, not a follow, to a private profile', async () => {
      prisma.user.findUnique
        .mockResolvedValueOnce({ id: 'u1' })
        .mockResolvedValueOnce({ name: 'Me', username: null, email: 'm@x.io' });
      prisma.userSettings.upsert.mockResolvedValue({ publicProfile: false });
      prisma.friendship.findUnique.mockResolvedValue(null);
      prisma.friendship.upsert.mockResolvedValue({});

      const result = await service.followUser('me', 'u1');

      expect(result.status).toBe('PENDING');
      expect(prisma.friendship.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          update: { status: 'PENDING', kind: 'FOLLOW' },
          create: expect.objectContaining({ status: 'PENDING', kind: 'FOLLOW' }),
        }),
      );
      expect(notifications.notify).toHaveBeenCalledWith(
        'u1',
        expect.objectContaining({ action: 'requested to follow you' }),
      );
    });

    it('does not create a second request while one is already pending', async () => {
      prisma.user.findUnique.mockResolvedValueOnce({ id: 'u1' });
      prisma.userSettings.upsert.mockResolvedValue({ publicProfile: false });
      prisma.friendship.findUnique.mockResolvedValue({ status: 'PENDING' });

      const result = await service.followUser('me', 'u1');

      expect(result.status).toBe('PENDING');
      expect(prisma.friendship.upsert).not.toHaveBeenCalled();
      expect(notifications.notify).not.toHaveBeenCalled();
    });
  });

  describe('follow requests', () => {
    it('only the private user can accept, and accepting makes it a follow', async () => {
      prisma.friendship.findUnique.mockResolvedValue({
        id: 'r1',
        senderId: 'requester',
        receiverId: 'me',
        status: 'PENDING',
        kind: 'FOLLOW',
      });
      prisma.user.findUnique.mockResolvedValue({ name: 'Me', username: null, email: 'm@x.io' });

      const result = await service.acceptFollowRequest('me', 'r1');

      expect(result.status).toBe('ACCEPTED');
      expect(prisma.friendship.update).toHaveBeenCalledWith({
        where: { id: 'r1' },
        data: { status: 'ACCEPTED' },
      });
      expect(notifications.notify).toHaveBeenCalledWith(
        'requester',
        expect.objectContaining({ action: 'accepted your follow request' }),
      );
    });

    it('refuses to accept a request addressed to someone else', async () => {
      prisma.friendship.findUnique.mockResolvedValue({
        id: 'r1',
        senderId: 'requester',
        receiverId: 'someone-else',
        status: 'PENDING',
      });

      await expect(service.acceptFollowRequest('me', 'r1')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.friendship.update).not.toHaveBeenCalled();
    });

    it('declining removes only the caller\'s pending request', async () => {
      prisma.friendship.deleteMany.mockResolvedValue({ count: 1 });

      await service.declineFollowRequest('me', 'r1');

      expect(prisma.friendship.deleteMany).toHaveBeenCalledWith({
        where: { id: 'r1', receiverId: 'me', status: 'PENDING', kind: 'FOLLOW' },
      });
    });
  });
});
