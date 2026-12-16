import { ActivityFeedService } from './activity-feed.service';

describe('ActivityFeedService timelines', () => {
  const prisma = {
    user: { findUnique: jest.fn() },
    friendship: { findMany: jest.fn(), count: jest.fn() },
    activity: { findMany: jest.fn(), count: jest.fn() },
    book: { findMany: jest.fn() },
    userSettings: { findMany: jest.fn() },
  };
  let service: ActivityFeedService;

  const at = (iso: string) => new Date(iso);

  beforeEach(() => {
    jest.resetAllMocks();
    prisma.book.findMany.mockResolvedValue([]);
    prisma.userSettings.findMany.mockResolvedValue([]);
    service = new ActivityFeedService(prisma as any);
  });

  describe('my activity', () => {
    beforeEach(() => {
      prisma.user.findUnique.mockResolvedValue({
        id: 'me',
        name: 'Me',
        email: 'me@x.io',
      });
    });

    it('merges my book activity with who I followed and who followed me, newest first', async () => {
      prisma.activity.findMany.mockResolvedValue([
        {
          id: 'a1',
          userId: 'me',
          type: 'LOGGED_BOOK',
          metadata: { title: 'Dune', actionText: 'started reading' },
          createdAt: at('2026-12-01T10:00:00Z'),
        },
      ]);
      prisma.friendship.findMany.mockResolvedValue([
        {
          id: 'f1',
          senderId: 'me',
          receiverId: 'u1',
          updatedAt: at('2026-12-02T10:00:00Z'),
          sender: { id: 'me', name: 'Me', username: 'me' },
          receiver: { id: 'u1', name: 'Ada Lovelace', username: 'ada' },
        },
        {
          id: 'f2',
          senderId: 'u2',
          receiverId: 'me',
          updatedAt: at('2026-11-30T10:00:00Z'),
          sender: { id: 'u2', name: null, username: 'grace' },
          receiver: { id: 'me', name: 'Me', username: 'me' },
        },
      ]);
      prisma.activity.count.mockResolvedValue(1);
      prisma.friendship.count.mockResolvedValue(2);

      const result: any = await service.getTimeline('me', 20, 1, 'me');

      expect(result.data.map((i: any) => i.type)).toEqual([
        'FOLLOW_SENT',
        'LOGGED_BOOK',
        'FOLLOW_RECEIVED',
      ]);
      expect(result.data[0].metadata).toEqual({
        personId: 'u1',
        personName: 'Ada Lovelace',
        personUsername: 'ada',
      });
      expect(result.data[2].metadata.personName).toBe('grace');
      expect(result.pagination).toEqual({
        total: 3,
        page: 1,
        limit: 20,
        totalPages: 1,
      });
    });

    it("never puts anyone's email on a follow entry", async () => {
      prisma.activity.findMany.mockResolvedValue([]);
      prisma.friendship.findMany.mockResolvedValue([]);
      prisma.activity.count.mockResolvedValue(0);
      prisma.friendship.count.mockResolvedValue(0);

      await service.getTimeline('me', 20, 1, 'me');

      const args = prisma.friendship.findMany.mock.calls[0][0];
      expect(JSON.stringify(args.include)).not.toContain('email');
    });

    it('pages through the merged list correctly', async () => {
      prisma.activity.findMany.mockResolvedValue([
        {
          id: 'a1',
          type: 'LOGGED_BOOK',
          metadata: { title: 'A' },
          createdAt: at('2026-12-03T00:00:00Z'),
        },
        {
          id: 'a2',
          type: 'LOGGED_BOOK',
          metadata: { title: 'B' },
          createdAt: at('2026-12-01T00:00:00Z'),
        },
      ]);
      prisma.friendship.findMany.mockResolvedValue([
        {
          id: 'f1',
          senderId: 'me',
          receiverId: 'u1',
          updatedAt: at('2026-12-02T00:00:00Z'),
          sender: { id: 'me', name: 'Me', username: null },
          receiver: { id: 'u1', name: 'Ada', username: null },
        },
      ]);
      prisma.activity.count.mockResolvedValue(2);
      prisma.friendship.count.mockResolvedValue(1);

      const page2: any = await service.getTimeline('me', 2, 2, 'me');

      // Merged order is A (12-03), follow (12-02), B (12-01); page 2 is just B
      expect(page2.data.map((i: any) => i.id)).toEqual(['a2']);
      expect(page2.pagination.totalPages).toBe(2);
      // Each source is asked for the newest skip + limit rows
      expect(prisma.activity.findMany.mock.calls[0][0].take).toBe(4);
    });
  });

  describe("friends' activity", () => {
    it('excludes follow-style and backdated entries from friends feeds', async () => {
      prisma.friendship.findMany.mockResolvedValue([
        { senderId: 'me', receiverId: 'u1' },
      ]);
      prisma.activity.findMany.mockResolvedValue([]);
      prisma.activity.count.mockResolvedValue(0);

      await service.getTimeline('me', 20, 1, 'friends');

      const where = prisma.activity.findMany.mock.calls[0][0].where;
      expect(where.userId).toEqual({ in: ['u1'] });
      expect(where.type.notIn).toEqual(
        expect.arrayContaining(['BECAME_FRIENDS', 'LOGGED_BOOK_PAST']),
      );
      expect(prisma.activity.count.mock.calls[0][0].where.type.notIn).toEqual(
        where.type.notIn,
      );
    });

    it('falls back to safe paging values for junk input', async () => {
      prisma.friendship.findMany.mockResolvedValue([]);
      prisma.activity.findMany.mockResolvedValue([]);
      prisma.activity.count.mockResolvedValue(0);

      await service.getTimeline('me', NaN, -3, 'friends');

      const args = prisma.activity.findMany.mock.calls[0][0];
      expect(args.take).toBe(20);
      expect(args.skip).toBe(0);
    });
  });
});
