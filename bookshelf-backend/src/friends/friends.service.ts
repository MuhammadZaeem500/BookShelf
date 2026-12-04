import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FriendshipStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';

@Injectable()
export class FriendsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
  ) {}

  private async displayName(userId: string) {
    const u = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, username: true, email: true },
    });
    return u?.name || u?.username || u?.email || 'Someone';
  }

  async searchUsers(currentUserId: string, query: string) {
    if (!query || query.trim().length === 0) return [];

    return this.prisma.user.findMany({
      where: {
        id: { not: currentUserId },
        OR: [
          { email: { contains: query, mode: 'insensitive' } },
          { name: { contains: query, mode: 'insensitive' } },
        ],
      },
      select: {
        id: true,
        email: true,
        name: true,
      },
      take: 10,
    });
  }

  async sendRequest(senderId: string, receiverId: string) {
    if (senderId === receiverId) {
      throw new BadRequestException('Cannot send friend request to yourself');
    }

    const targetUser = await this.prisma.user.findUnique({
      where: { id: receiverId },
    });
    if (!targetUser) throw new NotFoundException('User not found');

    const existing = await this.prisma.friendship.findFirst({
      where: {
        OR: [
          { senderId, receiverId },
          { senderId: receiverId, receiverId: senderId },
        ],
      },
    });

    if (existing) {
      throw new ConflictException(
        `Friend request already exists with status: ${existing.status}`,
      );
    }

    const friendship = await this.prisma.friendship.create({
      data: { senderId, receiverId, status: FriendshipStatus.PENDING },
    });

    await this.notifications.notify(receiverId, {
      type: 'friend',
      actorName: await this.displayName(senderId),
      action: 'sent you a friend request',
    });

    return friendship;
  }

  async respondToRequest(userId: string, requestId: string, accept: boolean) {
    const request = await this.prisma.friendship.findUnique({
      where: { id: requestId },
    });

    if (!request || request.receiverId !== userId) {
      throw new NotFoundException('Friend request not found');
    }

    // Use Prisma enum values instead of raw strings
    const updatedStatus = accept
      ? FriendshipStatus.ACCEPTED
      : FriendshipStatus.REJECTED;

    const updated = await this.prisma.friendship.update({
      where: { id: requestId },
      data: { status: updatedStatus },
    });

    if (accept) {
      await this.prisma.activity.create({
        data: {
          userId,
          type: 'BECAME_FRIENDS',
          metadata: { friendId: request.senderId },
        },
      });

      await this.notifications.notify(request.senderId, {
        type: 'friend',
        actorName: await this.displayName(userId),
        action: 'accepted your friend request',
      });
    }

    return updated;
  }

  async getFriends(userId: string) {
    const friendships = await this.prisma.friendship.findMany({
      where: {
        status: FriendshipStatus.ACCEPTED,
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      include: {
        sender: { select: { id: true, email: true, name: true } },
        receiver: { select: { id: true, email: true, name: true } },
      },
    });

    return friendships.map((f) =>
      f.senderId === userId ? f.receiver : f.sender,
    );
  }

  async getPendingRequests(userId: string) {
    return this.prisma.friendship.findMany({
      where: { receiverId: userId, status: FriendshipStatus.PENDING },
      include: {
        sender: { select: { id: true, email: true, name: true } },
      },
    });
  }

  async getUserProfile(targetUserId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        _count: {
          select: {
            userBooks: true,
            reviews: true,
          },
        },
      },
    });

    if (!user) throw new NotFoundException('User profile not found');
    return user;
  }
}
