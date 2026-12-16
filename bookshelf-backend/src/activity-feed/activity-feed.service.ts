import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FriendshipStatus } from '@prisma/client';
import { visibleUserIds } from '../privacy/profile-visibility';
import { CacheService } from '../cache/cache.service';
import { InvalidatesUsers } from '../cache/invalidates-users.decorator';

// What friends never see. Who someone follows isn't announced (follows are
// only shown to the people involved, on their own activity), books logged as
// "read earlier" would flood the feed, and BECAME_FRIENDS is a legacy type
// that follows now replace.
const HIDDEN_FROM_FRIENDS: string[] = ['BECAME_FRIENDS', 'LOGGED_BOOK_PAST'];
const HIDDEN_FROM_ME: string[] = ['BECAME_FRIENDS'];

@Injectable()
export class ActivityFeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService = CacheService.disabled(),
  ) {}

  // Cached for a minute per viewer. Activity logged by someone else shows up
  // in this viewer's feed within that minute.
  async getTimeline(
    userId: string,
    limit = 20,
    page = 1,
    scope: 'me' | 'friends' = 'friends',
  ) {
    const safeLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 50) : 20;
    const safePage = Number.isInteger(page) && page > 0 ? page : 1;
    return this.cache.getOrSet(
      `timeline:${scope}:${safeLimit}:${safePage}`,
      60,
      () => this.buildTimeline(userId, safeLimit, safePage, scope),
      userId,
    );
  }

  private async buildTimeline(
    userId: string,
    limit: number,
    page: number,
    scope: 'me' | 'friends',
  ) {

    if (scope === 'me') return this.getMyTimeline(userId, limit, page);

    const skip = (page - 1) * limit;

    const friendships = await this.prisma.friendship.findMany({
      where: {
        status: FriendshipStatus.ACCEPTED,
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
    });

    const friendIds = friendships.map((f) =>
      f.senderId === userId ? f.receiverId : f.senderId,
    );

    // A private account's activity reaches only its approved followers
    const targetUserIds = [...(await visibleUserIds(this.prisma, userId, friendIds))];

    const activities = await this.prisma.activity.findMany({
      where: {
        userId: { in: targetUserIds },
        type: { notIn: HIDDEN_FROM_FRIENDS },
      },
      include: {
        // Friends see a name only, never an email
        user: {
          select: { id: true, name: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip,
    });

    const totalCount = await this.prisma.activity.count({
      where: {
        userId: { in: targetUserIds },
        type: { notIn: HIDDEN_FROM_FRIENDS },
      },
    });

    const data = await this.attachCovers(activities);

    return {
      data,
      pagination: {
        total: totalCount,
        page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
      },
    };
  }

  // "My activity": what I did with books, plus who I followed and who followed
  // me. Follows are read straight from the friendships table, so the history
  // already exists and always matches the real follow state (unfollowing
  // removes the entry). Only name and username of the other person are
  // returned, never an email.
  private async getMyTimeline(userId: string, limit: number, page: number) {
    const skip = (page - 1) * limit;
    // Both sources are sorted newest-first, so the newest `skip + limit` of
    // each is enough to build any page of the merged list.
    const window = skip + limit;

    const activityWhere = { userId, type: { notIn: HIDDEN_FROM_ME } };
    const followWhere = {
      status: FriendshipStatus.ACCEPTED,
      OR: [{ senderId: userId }, { receiverId: userId }],
    };

    const [me, activities, follows, activityCount, followCount] =
      await Promise.all([
        this.prisma.user.findUnique({
          where: { id: userId },
          select: { id: true, name: true, email: true },
        }),
        this.prisma.activity.findMany({
          where: activityWhere,
          orderBy: { createdAt: 'desc' },
          take: window,
        }),
        this.prisma.friendship.findMany({
          where: followWhere,
          include: {
            sender: { select: { id: true, name: true, username: true } },
            receiver: { select: { id: true, name: true, username: true } },
          },
          orderBy: { updatedAt: 'desc' },
          take: window,
        }),
        this.prisma.activity.count({ where: activityWhere }),
        this.prisma.friendship.count({ where: followWhere }),
      ]);

    // A follow goes from sender (the follower) to receiver (the followed)
    const followItems = follows.map((f) => {
      const iFollowed = f.senderId === userId;
      const other = iFollowed ? f.receiver : f.sender;
      return {
        id: `follow-${f.id}`,
        userId,
        type: iFollowed ? 'FOLLOW_SENT' : 'FOLLOW_RECEIVED',
        metadata: {
          personId: other.id,
          personName: other.name || other.username || 'A reader',
          personUsername: other.username ?? undefined,
        },
        createdAt: f.updatedAt,
        user: me,
      };
    });
    const activityItems = activities.map((a) => ({ ...a, user: me }));

    const merged = [...activityItems, ...followItems]
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
      .slice(skip, window);

    const total = activityCount + followCount;
    return {
      data: await this.attachCovers(merged),
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  // Attach the stored cover (if any) to each activity by matching book title.
  // Items without a title (e.g. follows) are left untouched.
  private async attachCovers<T extends { metadata: unknown }>(
    items: T[],
  ): Promise<T[]> {
    const titles = Array.from(
      new Set(
        items
          .map((a) => (a.metadata as Record<string, any> | null)?.title)
          .filter((t): t is string => typeof t === 'string' && t.length > 0),
      ),
    );
    if (titles.length === 0) return items;

    const books = await this.prisma.book.findMany({
      where: {
        coverImage: { not: null },
        OR: titles.map((title) => ({
          title: { equals: title, mode: 'insensitive' as const },
        })),
      },
      select: { title: true, coverImage: true },
    });

    const coverByTitle = new Map<string, string>();
    for (const book of books) {
      if (book.coverImage) {
        coverByTitle.set(book.title.toLowerCase(), book.coverImage);
      }
    }

    return items.map((a) => {
      const meta = a.metadata as Record<string, any> | null;
      const cover =
        meta && typeof meta.title === 'string'
          ? coverByTitle.get(meta.title.toLowerCase())
          : undefined;
      return cover ? { ...a, metadata: { ...meta, coverImage: cover } } : a;
    });
  }

  @InvalidatesUsers((userId: string) => [userId])
  async logActivity(
    userId: string,
    type: string,
    metadata: {
      title: string;
      author?: string;
      actionText: string;
      rating?: number;
      review?: string;
      readOn?: string; // ISO date a book was read, for "added as read" entries
    },
  ) {
    return await this.prisma.activity.create({
      data: {
        userId,
        type,
        metadata: metadata as any,
      },
    });
  }
}
