import { CacheService } from '../cache/cache.service';
import { InvalidatesUsers } from '../cache/invalidates-users.decorator';
import {
  Injectable,
  BadRequestException,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FriendshipStatus } from '@prisma/client';
import { NotificationsService } from '../notifications/notifications.service';
import { canViewProfile } from '../privacy/profile-visibility';

@Injectable()
export class FriendsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly notifications: NotificationsService,
    private readonly cache: CacheService = CacheService.disabled(),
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

    // Emails are never returned, to anyone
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
        name: true,
      },
      take: 10,
    });
  }

  @InvalidatesUsers((senderId: string, receiverId: string) => [senderId, receiverId])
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

  @InvalidatesUsers((userId: string) => [userId])
  async respondToRequest(userId: string, requestId: string, accept: boolean) {
    const request = await this.prisma.friendship.findUnique({
      where: { id: requestId },
    });

    // Follow requests are accepted or declined only via /users/me/follow-requests
    if (!request || request.receiverId !== userId || request.kind !== 'FRIEND') {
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
        sender: { select: { id: true, name: true, username: true } },
        receiver: { select: { id: true, name: true, username: true } },
      },
    });

    return friendships.map((f) =>
      f.senderId === userId ? f.receiver : f.sender,
    );
  }

  async getPendingRequests(userId: string) {
    return this.prisma.friendship.findMany({
      where: {
        receiverId: userId,
        status: FriendshipStatus.PENDING,
        kind: 'FRIEND',
      },
      include: {
        sender: { select: { id: true, email: true, name: true } },
      },
    });
  }

  // A private account shows only its name and join date to viewers who are
  // not approved followers. Emails are never returned.
  async getUserProfile(viewerId: string, targetUserId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: targetUserId },
      select: {
        id: true,
        name: true,
        username: true,
        createdAt: true,
        settings: { select: { publicProfile: true } },
        _count: {
          select: {
            userBooks: true,
            reviews: true,
          },
        },
      },
    });

    if (!user) throw new NotFoundException('User profile not found');

    const visible = await canViewProfile(this.prisma, viewerId, targetUserId);
    if (!visible) {
      return {
        id: user.id,
        name: user.name,
        username: user.username,
        createdAt: user.createdAt,
        isPrivate: true,
        counts: null,
      };
    }
    const { settings, _count, ...rest } = user;
    return {
      ...rest,
      isPrivate: settings?.publicProfile === false,
      counts: { books: _count.userBooks, reviews: _count.reviews },
    };
  }
}
