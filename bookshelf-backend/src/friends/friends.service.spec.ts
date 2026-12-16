import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { FriendsService } from './friends.service';

// Friend requests and profile privacy, against mocks only.

const makePrisma = () => ({
  user: { findUnique: jest.fn(), findMany: jest.fn() },
  friendship: {
    findFirst: jest.fn(),
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  },
  activity: { create: jest.fn() },
  // Used by the privacy helper behind getUserProfile
  userSettings: { findMany: jest.fn() },
});

const buildService = () => {
  const prisma = makePrisma();
  const notifications = { notify: jest.fn().mockResolvedValue(undefined) };
  const service = new FriendsService(prisma as any, notifications as any);
  return { service, prisma, notifications };
};

describe('FriendsService', () => {
  let ctx: ReturnType<typeof buildService>;

  beforeEach(() => {
    ctx = buildService();
    ctx.prisma.user.findUnique.mockResolvedValue({
      id: 'them',
      name: 'Sam',
      username: 'sam',
      email: 'sam@example.com',
    });
    ctx.prisma.friendship.findFirst.mockResolvedValue(null);
    ctx.prisma.friendship.create.mockImplementation(async ({ data }) => ({
      id: 'f1',
      ...data,
    }));
    ctx.prisma.userSettings.findMany.mockResolvedValue([]);
  });

  describe('sending a friend request', () => {
    it('refuses to send a request to yourself', async () => {
      await expect(ctx.service.sendRequest('me', 'me')).rejects.toBeInstanceOf(
        BadRequestException,
      );
      expect(ctx.prisma.friendship.create).not.toHaveBeenCalled();
    });

    it('returns 404 for a user that does not exist', async () => {
      ctx.prisma.user.findUnique.mockResolvedValue(null);

      await expect(ctx.service.sendRequest('me', 'ghost')).rejects.toThrow(
        new NotFoundException('User not found'),
      );
      expect(ctx.prisma.friendship.create).not.toHaveBeenCalled();
    });

    it('creates a pending request and tells the receiver', async () => {
      await ctx.service.sendRequest('me', 'them');

      expect(ctx.prisma.friendship.create).toHaveBeenCalledWith({
        data: { senderId: 'me', receiverId: 'them', status: 'PENDING' },
      });
      expect(ctx.notifications.notify).toHaveBeenCalledWith(
        'them',
        expect.objectContaining({ type: 'friend', action: 'sent you a friend request' }),
      );
    });

    it('checks both directions, so a request already sent the other way is a conflict', async () => {
      ctx.prisma.friendship.findFirst.mockResolvedValue({
        senderId: 'them',
        receiverId: 'me',
        status: 'PENDING',
      });

      await expect(ctx.service.sendRequest('me', 'them')).rejects.toBeInstanceOf(
        ConflictException,
      );

      const where = ctx.prisma.friendship.findFirst.mock.calls[0][0].where;
      expect(where.OR).toEqual([
        { senderId: 'me', receiverId: 'them' },
        { senderId: 'them', receiverId: 'me' },
      ]);
      expect(ctx.prisma.friendship.create).not.toHaveBeenCalled();
      expect(ctx.notifications.notify).not.toHaveBeenCalled();
    });
  });

  describe('responding to a friend request', () => {
    const incoming = {
      id: 'f1',
      senderId: 'them',
      receiverId: 'me',
      kind: 'FRIEND',
      status: 'PENDING',
    };

    it('only the receiver can respond; anyone else gets 404', async () => {
      ctx.prisma.friendship.findUnique.mockResolvedValue({
        ...incoming,
        receiverId: 'someone-else',
      });

      await expect(ctx.service.respondToRequest('me', 'f1', true)).rejects.toThrow(
        new NotFoundException('Friend request not found'),
      );
      expect(ctx.prisma.friendship.update).not.toHaveBeenCalled();
    });

    it('does not let friend-request endpoints answer a follow request', async () => {
      ctx.prisma.friendship.findUnique.mockResolvedValue({
        ...incoming,
        kind: 'FOLLOW',
      });

      await expect(ctx.service.respondToRequest('me', 'f1', true)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('accepting marks it ACCEPTED, logs a friendship event and notifies the sender', async () => {
      ctx.prisma.friendship.findUnique.mockResolvedValue(incoming);
      ctx.prisma.friendship.update.mockResolvedValue({ ...incoming, status: 'ACCEPTED' });

      const result = await ctx.service.respondToRequest('me', 'f1', true);

      expect(ctx.prisma.friendship.update).toHaveBeenCalledWith({
        where: { id: 'f1' },
        data: { status: 'ACCEPTED' },
      });
      expect(result.status).toBe('ACCEPTED');
      expect(ctx.prisma.activity.create).toHaveBeenCalledWith({
        data: {
          userId: 'me',
          type: 'BECAME_FRIENDS',
          metadata: { friendId: 'them' },
        },
      });
      expect(ctx.notifications.notify).toHaveBeenCalledWith(
        'them',
        expect.objectContaining({ action: 'accepted your friend request' }),
      );
    });

    it('declining marks it REJECTED and stays silent: no activity, no notification', async () => {
      ctx.prisma.friendship.findUnique.mockResolvedValue(incoming);
      ctx.prisma.friendship.update.mockResolvedValue({ ...incoming, status: 'REJECTED' });

      await ctx.service.respondToRequest('me', 'f1', false);

      expect(ctx.prisma.friendship.update).toHaveBeenCalledWith({
        where: { id: 'f1' },
        data: { status: 'REJECTED' },
      });
      expect(ctx.prisma.activity.create).not.toHaveBeenCalled();
      expect(ctx.notifications.notify).not.toHaveBeenCalled();
    });
  });

  describe('friends list', () => {
    it('returns the other person from each accepted friendship, in either direction', async () => {
      const sam = { id: 'them', name: 'Sam', username: 'sam' };
      const ada = { id: 'ada', name: 'Ada', username: 'ada' };
      const me = { id: 'me', name: 'Me', username: 'me' };
      ctx.prisma.friendship.findMany.mockResolvedValue([
        { senderId: 'me', receiverId: 'them', sender: me, receiver: sam },
        { senderId: 'ada', receiverId: 'me', sender: ada, receiver: me },
      ]);

      const friends = await ctx.service.getFriends('me');

      expect(friends).toEqual([sam, ada]);
      expect(ctx.prisma.friendship.findMany.mock.calls[0][0].where).toEqual(
        expect.objectContaining({ status: 'ACCEPTED' }),
      );
    });

    it('lists only pending requests addressed to you, never ones you sent', async () => {
      ctx.prisma.friendship.findMany.mockResolvedValue([]);

      await ctx.service.getPendingRequests('me');

      expect(ctx.prisma.friendship.findMany.mock.calls[0][0].where).toEqual({
        receiverId: 'me',
        status: 'PENDING',
        kind: 'FRIEND',
      });
    });
  });

  describe('profile privacy', () => {
    const profile = {
      id: 'them',
      name: 'Sam',
      username: 'sam',
      createdAt: new Date('2024-01-01T00:00:00.000Z'),
      settings: { publicProfile: false },
      _count: { userBooks: 12, reviews: 3 },
    };

    it('shows a public profile with its counts to anyone', async () => {
      ctx.prisma.user.findUnique.mockResolvedValue({
        ...profile,
        settings: { publicProfile: true },
      });

      const result = await ctx.service.getUserProfile('stranger', 'them');

      expect(result).toEqual(
        expect.objectContaining({
          isPrivate: false,
          counts: { books: 12, reviews: 3 },
        }),
      );
    });

    it('hides a private profile\'s counts from a viewer who does not follow them', async () => {
      ctx.prisma.user.findUnique.mockResolvedValue(profile);
      ctx.prisma.userSettings.findMany.mockResolvedValue([{ userId: 'them' }]);
      ctx.prisma.friendship.findMany.mockResolvedValue([]);

      const result = await ctx.service.getUserProfile('stranger', 'them');

      expect(result).toEqual({
        id: 'them',
        name: 'Sam',
        username: 'sam',
        createdAt: profile.createdAt,
        isPrivate: true,
        counts: null,
      });
    });

    it('shows a private profile to a viewer whose follow was approved', async () => {
      ctx.prisma.user.findUnique.mockResolvedValue(profile);
      ctx.prisma.userSettings.findMany.mockResolvedValue([{ userId: 'them' }]);
      ctx.prisma.friendship.findMany.mockResolvedValue([{ receiverId: 'them' }]);

      const result = await ctx.service.getUserProfile('approved-follower', 'them');

      expect(result).toEqual(
        expect.objectContaining({
          isPrivate: true,
          counts: { books: 12, reviews: 3 },
        }),
      );
    });

    it('never returns an email address on a profile', async () => {
      ctx.prisma.user.findUnique.mockResolvedValue({
        ...profile,
        settings: { publicProfile: true },
      });

      const result = await ctx.service.getUserProfile('stranger', 'them');

      expect(JSON.stringify(result)).not.toContain('@');
    });

    it('returns 404 for an unknown profile', async () => {
      ctx.prisma.user.findUnique.mockResolvedValue(null);

      await expect(ctx.service.getUserProfile('me', 'ghost')).rejects.toThrow(
        new NotFoundException('User profile not found'),
      );
    });
  });
});
