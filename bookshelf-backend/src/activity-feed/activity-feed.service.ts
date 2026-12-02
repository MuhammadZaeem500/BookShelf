import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FriendshipStatus } from '@prisma/client';

@Injectable()
export class ActivityFeedService {
  constructor(private readonly prisma: PrismaService) {}

  async getTimeline(
    userId: string,
    limit = 20,
    page = 1,
    scope: 'me' | 'friends' = 'friends',
  ) {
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

    const targetUserIds = scope === 'me' ? [userId] : friendIds;

    const activities = await this.prisma.activity.findMany({
      where: {
        userId: { in: targetUserIds },
      },
      include: {
        user: {
          select: { id: true, name: true, email: true },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip,
    });

    const totalCount = await this.prisma.activity.count({
      where: { userId: { in: targetUserIds } },
    });

    // Attach the stored cover (if any) to each activity by matching book title
    const titles = Array.from(
      new Set(
        activities
          .map((a) => (a.metadata as Record<string, any> | null)?.title)
          .filter((t): t is string => typeof t === 'string' && t.length > 0),
      ),
    );

    const books = titles.length
      ? await this.prisma.book.findMany({
          where: {
            coverImage: { not: null },
            OR: titles.map((title) => ({
              title: { equals: title, mode: 'insensitive' as const },
            })),
          },
          select: { title: true, coverImage: true },
        })
      : [];

    const coverByTitle = new Map<string, string>();
    for (const book of books) {
      if (book.coverImage) {
        coverByTitle.set(book.title.toLowerCase(), book.coverImage);
      }
    }

    const data = activities.map((a) => {
      const meta = a.metadata as Record<string, any> | null;
      const cover =
        meta && typeof meta.title === 'string'
          ? coverByTitle.get(meta.title.toLowerCase())
          : undefined;
      return cover ? { ...a, metadata: { ...meta, coverImage: cover } } : a;
    });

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

  async logActivity(
    userId: string,
    type: string,
    metadata: {
      title: string;
      author?: string;
      actionText: string;
      rating?: number;
      review?: string;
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