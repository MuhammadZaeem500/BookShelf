import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FriendshipStatus } from '@prisma/client';

@Injectable()
export class ActivityFeedService {
  constructor(private readonly prisma: PrismaService) {}

  async getTimeline(userId: string, limit = 20, page = 1) {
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

    const targetUserIds = [userId, ...friendIds];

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

    return {
      data: activities,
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