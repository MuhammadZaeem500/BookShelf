import { CacheService } from '../cache/cache.service';
import { InvalidatesUsers } from '../cache/invalidates-users.decorator';
import {
  Injectable,
  ConflictException,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
  HttpException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FollowPermission, ReadingStatus } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { NotificationsService } from '../notifications/notifications.service';
import { visibleUserIds } from '../privacy/profile-visibility';

export const DEFAULT_NOTIFICATION_SETTINGS = {
  newFollowers: true,
  friendActivity: true,
  bookRecommendations: true,
  reviewLikesComments: true,
  emailNotifications: false,
} as const;

export type ConnectionType = 'friends' | 'followers' | 'following';

interface ConnectionSets {
  followers: Set<string>;
  following: Set<string>;
}

function mutualIds(sets: ConnectionSets): string[] {
  return [...sets.following].filter((id) => sets.followers.has(id));
}

function connectionIds(sets: ConnectionSets, type: ConnectionType): string[] {
  if (type === 'followers') return [...sets.followers];
  if (type === 'following') return [...sets.following];
  return mutualIds(sets);
}

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
    private cache: CacheService = CacheService.disabled(),
  ) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        username: true,
        bio: true,
        avatarUrl: true,
      },
    });
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  // Counts change on follow, shelf and review changes, all of which invalidate
  async getUserStats(userId: string) {
    return this.cache.getOrSet('stats', 120, () => this.buildUserStats(userId), userId);
  }

  private async buildUserStats(userId: string) {
    const [booksRead, reading, wantToRead, reviews, connections] =
      await Promise.all([
        this.prisma.userBook.count({ where: { userId, status: 'READ' } }),
        this.prisma.userBook.count({ where: { userId, status: 'READING' } }),
        this.prisma.userBook.count({
          where: { userId, status: 'WANT_TO_READ' },
        }),
        this.prisma.review.count({ where: { userId } }),
        this.connectionSets(userId),
      ]);

    return {
      booksRead,
      reading,
      wantToRead,
      reviews,
      followers: connections.followers.size,
      following: connections.following.size,
      // Friends are mutual follows, so the count matches the Friends list
      friends: mutualIds(connections).length,
    };
  }

  /** Accepted follow edges in both directions, as sets of user ids. */
  private async connectionSets(userId: string): Promise<ConnectionSets> {
    const links = await this.prisma.friendship.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [{ senderId: userId }, { receiverId: userId }],
      },
      select: { senderId: true, receiverId: true },
    });
    const following = new Set<string>();
    const followers = new Set<string>();
    for (const link of links) {
      if (link.senderId === userId) following.add(link.receiverId);
      else followers.add(link.senderId);
    }
    return { followers, following };
  }

  /**
   * The people in one relationship group of the current user, with the
   * fields needed for a row: name, handle, avatar, bio, private flag and the
   * current follow state. Emails are never returned.
   */
  async getConnections(userId: string, type: ConnectionType) {
    const sets = await this.connectionSets(userId);
    const ids = connectionIds(sets, type);
    if (ids.length === 0) return { items: [] };

    const [users, visible] = await Promise.all([
      this.prisma.user.findMany({
        where: { id: { in: ids } },
        select: {
          id: true,
          name: true,
          username: true,
          avatarUrl: true,
          bio: true,
          settings: { select: { publicProfile: true } },
        },
        orderBy: [{ name: 'asc' }, { username: 'asc' }],
      }),
      visibleUserIds(this.prisma, userId, ids),
    ]);

    return {
      items: users.map((u) => ({
        id: u.id,
        name: u.name || u.username || 'Reader',
        username: u.username,
        avatarUrl: u.avatarUrl,
        // A private account's bio is shown only to its approved followers
        bio: visible.has(u.id) ? u.bio : null,
        isPrivate: u.settings?.publicProfile === false,
        isFollowing: sets.following.has(u.id),
        followsYou: sets.followers.has(u.id),
      })),
    };
  }

  async createFavoriteShareCard(userId: string, input: { bookId: string; note?: string }) {
    const favorite = await this.prisma.userBook.findFirst({
      where: { userId, bookId: input.bookId, isFavorite: true },
    });
    if (!favorite) throw new NotFoundException('Book is not one of your favorites.');
    const card = await this.prisma.favoriteShareCard.upsert({
      where: { userId_bookId: { userId, bookId: input.bookId } },
      create: { userId, bookId: input.bookId, note: input.note?.trim() || null },
      update: { note: input.note?.trim() || null, isPublic: true },
      include: { book: true },
    });
    return {
      shareCard: {
        ...card,
        book: { ...card.book, coverUrl: card.book.coverImage },
      },
      shareUrl: `/share/${card.shareSlug}`,
    };
  }

  async getFavoriteShareCards(userId: string, bookId?: string) {
    return this.prisma.favoriteShareCard.findMany({
      where: { userId, ...(bookId ? { bookId } : {}) },
      include: { book: true },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async updateFavoriteShareCard(userId: string, id: string, input: { note?: string; isPublic?: boolean }) {
    const existing = await this.prisma.favoriteShareCard.findFirst({ where: { id, userId } });
    if (!existing) throw new NotFoundException('Share card not found.');
    return this.prisma.favoriteShareCard.update({
      where: { id },
      data: { ...(input.note !== undefined ? { note: input.note.trim() || null } : {}), ...(input.isPublic !== undefined ? { isPublic: input.isPublic } : {}) },
      include: { book: true },
    });
  }

  async deleteFavoriteShareCard(userId: string, id: string) {
    const result = await this.prisma.favoriteShareCard.deleteMany({ where: { id, userId } });
    if (!result.count) throw new NotFoundException('Share card not found.');
    return { message: 'Share card revoked' };
  }

  async getPublicFavoriteShareCard(slug: string) {
    const card = await this.prisma.favoriteShareCard.findUnique({
      where: { shareSlug: slug },
      include: {
        book: true,
        user: { select: { name: true, username: true, settings: { select: { publicProfile: true } } } },
      },
    });
    if (!card || !card.isPublic) throw new NotFoundException('Share card not found.');
    // A public link has no viewer, so a private account's cards stay hidden
    if (card.user.settings?.publicProfile === false) {
      throw new NotFoundException('Share card not found.');
    }
    await this.prisma.favoriteShareCard.update({ where: { id: card.id }, data: { viewCount: { increment: 1 } } });
    return {
      shareSlug: card.shareSlug, note: card.note, viewCount: card.viewCount + 1,
      reader: card.user.name || card.user.username || 'A Bookshelf reader',
      book: card.book,
    };
  }
  async getFollowers(userId: string) {
    const friendships = await this.prisma.friendship.findMany({
      where: { receiverId: userId, status: 'ACCEPTED' },
      include: {
        sender: {
          select: {
            id: true,
            name: true,
            username: true,
            bio: true,
          },
        },
      },
    });
    return friendships.map((f) => f.sender);
  }

  async getFollowing(userId: string) {
    const friendships = await this.prisma.friendship.findMany({
      where: { senderId: userId, status: 'ACCEPTED' },
      include: {
        receiver: {
          select: {
            id: true,
            name: true,
            username: true,
            bio: true,
          },
        },
      },
    });
    return friendships.map((f) => f.receiver);
  }

  async updateUser(
    id: string,
    dto: {
      name?: string;
      username?: string;
      bio?: string;
      location?: string;
      email?: string;
      avatarUrl?: string | null;
    },
  ) {
    try {
      const dataToUpdate: Record<string, any> = {};

      if (dto.name !== undefined) dataToUpdate.name = dto.name;
      if (dto.username !== undefined) dataToUpdate.username = dto.username;
      if (dto.bio !== undefined) dataToUpdate.bio = dto.bio;
      if (dto.location !== undefined) dataToUpdate.location = dto.location;
      if (dto.email !== undefined) dataToUpdate.email = dto.email;
      if (dto.avatarUrl !== undefined) {
        if (
          dto.avatarUrl !== null &&
          (!/^data:image\/(?:png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(dto.avatarUrl) ||
            dto.avatarUrl.length > 2_000_000)
        ) {
          throw new BadRequestException('Invalid or oversized profile picture.');
        }
        dataToUpdate.avatarUrl = dto.avatarUrl;
      }

      return await this.prisma.user.update({
        where: { id },
        data: dataToUpdate,
      });
    } catch (error) {
      if (error instanceof HttpException) throw error;
      console.error('Prisma Profile Update Error:', error);
      throw new InternalServerErrorException('Could not update user profile');
    }
  }

  async getNotificationSettings(userId: string) {
    const settings = await this.prisma.notificationPreferences.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
    return {
      newFollowers: settings.newFollowers,
      friendActivity: settings.friendActivity,
      bookRecommendations: settings.bookRecommendations,
      reviewLikesComments: settings.reviewLikesComments,
      emailNotifications: settings.emailNotifications,
    };
  }

  async updateNotificationSettings(
    userId: string,
    input: {
      newFollowers?: boolean;
      friendActivity?: boolean;
      bookRecommendations?: boolean;
      reviewLikesComments?: boolean;
      emailNotifications?: boolean;
    },
  ) {
    const data: {
      newFollowers?: boolean;
      friendActivity?: boolean;
      bookRecommendations?: boolean;
      reviewLikesComments?: boolean;
      emailNotifications?: boolean;
    } = {};
    if (input.newFollowers !== undefined) data.newFollowers = input.newFollowers;
    if (input.friendActivity !== undefined) data.friendActivity = input.friendActivity;
    if (input.bookRecommendations !== undefined) {
      data.bookRecommendations = input.bookRecommendations;
    }
    if (input.reviewLikesComments !== undefined) {
      data.reviewLikesComments = input.reviewLikesComments;
    }
    if (input.emailNotifications !== undefined) {
      data.emailNotifications = input.emailNotifications;
    }
    if (!Object.keys(data).length) {
      throw new BadRequestException('At least one notification setting is required');
    }
    const settings = await this.prisma.notificationPreferences.upsert({
      where: { userId },
      create: { userId, ...data },
      update: data,
    });
    return {
      newFollowers: settings.newFollowers,
      friendActivity: settings.friendActivity,
      bookRecommendations: settings.bookRecommendations,
      reviewLikesComments: settings.reviewLikesComments,
      emailNotifications: settings.emailNotifications,
    };
  }

  private async ensureSettings(userId: string) {
    return this.prisma.userSettings.upsert({
      where: { userId },
      create: { userId },
      update: {},
    });
  }

  async getSettings(userId: string) {
    const [privacy, notifications, settings] = await Promise.all([
      this.getPrivacySettings(userId),
      this.getNotificationSettings(userId),
      this.ensureSettings(userId),
    ]);
    return {
      privacy,
      notifications,
      appearance: { theme: settings.theme },
      readingPreferences: {
        defaultStatus: this.statusLabel(settings.defaultStatus),
        preferredGenres: settings.preferredGenres,
        annualGoal: settings.annualGoal,
      },
    };
  }

  async getPrivacySettings(userId: string) {
    const settings = await this.ensureSettings(userId);
    return {
      publicProfile: settings.publicProfile,
      whoCanFollow: this.followLabel(settings.whoCanFollow),
      readingActivity: settings.readingActivity,
      reviewsVisible: settings.reviewsVisible,
    };
  }

  async updatePrivacySettings(userId: string, input: any) {
    const data: any = {};
    for (const key of ['publicProfile', 'readingActivity', 'reviewsVisible']) {
      if (input[key] !== undefined) data[key] = input[key];
    }
    if (input.whoCanFollow !== undefined) {
      data.whoCanFollow = this.followPermission(input.whoCanFollow);
    }
    const settings = await this.prisma.userSettings.upsert({
      where: { userId }, create: { userId, ...data }, update: data,
    });
    return {
      publicProfile: settings.publicProfile,
      whoCanFollow: this.followLabel(settings.whoCanFollow),
      readingActivity: settings.readingActivity,
      reviewsVisible: settings.reviewsVisible,
    };
  }

  async getAppearanceSettings(userId: string) {
    const settings = await this.ensureSettings(userId);
    return { theme: settings.theme };
  }

  async updateAppearanceSettings(userId: string, input: any) {
    const settings = await this.prisma.userSettings.upsert({
      where: { userId }, create: { userId, theme: input.theme }, update: { theme: input.theme },
    });
    return { theme: settings.theme };
  }

  async getReadingPreferences(userId: string) {
    const settings = await this.ensureSettings(userId);
    return {
      defaultStatus: this.statusLabel(settings.defaultStatus),
      preferredGenres: settings.preferredGenres,
      annualGoal: settings.annualGoal,
    };
  }

  async updateReadingPreferences(userId: string, input: any) {
    const data: any = {};
    if (input.defaultStatus !== undefined) {
      data.defaultStatus = this.statusValue(input.defaultStatus);
    }
    if (input.preferredGenres !== undefined) data.preferredGenres = input.preferredGenres;
    if (input.annualGoal !== undefined) data.annualGoal = input.annualGoal;
    const settings = await this.prisma.userSettings.upsert({
      where: { userId }, create: { userId, ...data }, update: data,
    });
    return {
      defaultStatus: this.statusLabel(settings.defaultStatus),
      preferredGenres: settings.preferredGenres,
      annualGoal: settings.annualGoal,
    };
  }

  private followPermission(value: string): FollowPermission {
    if (value === 'Anyone' || value === 'ANYONE') return FollowPermission.ANYONE;
    if (value === 'Only Friends' || value === 'FRIENDS_ONLY') return FollowPermission.FRIENDS_ONLY;
    return FollowPermission.NOBODY;
  }
  private followLabel(value: FollowPermission) {
    return value === FollowPermission.ANYONE ? 'Anyone' : value === FollowPermission.FRIENDS_ONLY ? 'Only Friends' : 'No One';
  }
  private statusValue(value: string): ReadingStatus {
    if (value === 'CURRENTLY_READING' || value === 'Currently Reading') return ReadingStatus.READING;
    if (value === 'Currently Reading') return ReadingStatus.READING;
    if (value === 'Want to Read') return ReadingStatus.WANT_TO_READ;
    if (value === 'Finished') return ReadingStatus.READ;
    return value as ReadingStatus;
  }
  private statusLabel(value: ReadingStatus) {
    return value;
  }

  async getWeeklyStats(userId: string) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [booksFinished, reviewsWritten, userBooks] = await Promise.all([
      this.prisma.userBook.count({
        where: {
          userId,
          status: 'READ',
          OR: [
            { finishedAt: { gte: sevenDaysAgo } },
            { finishedAt: null, updatedAt: { gte: sevenDaysAgo } },
          ],
        },
      }),
      this.prisma.review.count({
        where: { userId, createdAt: { gte: sevenDaysAgo } },
      }),
      this.prisma.userBook.findMany({
        where: {
          userId,
          updatedAt: { gte: sevenDaysAgo },
          // Books logged as read long ago (added today) don't count as
          // pages read this week.
          NOT: { status: 'READ', finishedAt: { lt: sevenDaysAgo } },
        },
        select: { pagesRead: true },
      }),
    ]);

    const pagesRead = userBooks.reduce(
      (sum, ub) => sum + (ub.pagesRead || 0),
      0,
    );

    return { booksFinished, pagesRead, reviewsWritten };
  }

  async getSuggestedUsers(userId: string) {
    return this.cache.getOrSet('suggestions', 120, () => this.buildSuggestedUsers(userId), userId);
  }

  private async buildSuggestedUsers(userId: string) {
    const users = await this.prisma.user.findMany({
      where: { id: { not: userId } },
      take: 5,
      select: {
        id: true,
        name: true,
        username: true,
        settings: { select: { publicProfile: true } },
        _count: { select: { userBooks: true } },
      },
    });

    // The current user's own outgoing follows and requests, so the button
    // state survives a reload
    const ids = users.map((u) => u.id);
    const [outgoing, visible] = await Promise.all([
      this.prisma.friendship.findMany({
        where: { senderId: userId, receiverId: { in: ids } },
        select: { receiverId: true, status: true, kind: true },
      }),
      visibleUserIds(this.prisma, userId, ids),
    ]);
    const status = new Map(outgoing.map((f) => [f.receiverId, f]));

    return users.map((u) => {
      const link = status.get(u.id);
      return {
        id: u.id,
        name: u.name || u.username || 'Anonymous Reader',
        username: u.username,
        mutualCount: 0,
        // Hidden for private accounts the viewer is not approved to see
        booksCount: visible.has(u.id) ? u._count.userBooks : null,
        isPrivate: u.settings?.publicProfile === false,
        isFollowing: link?.status === 'ACCEPTED',
        isRequested: link?.status === 'PENDING' && link.kind === 'FOLLOW',
      };
    });
  }

  // People search for the navbar. Only name and username are searched and no
  // email is ever returned; only verified accounts (the ones that can sign in)
  // are listed.
  async searchUsers(userId: string, query: string, limit = 6) {
    const q = query?.trim();
    if (!q || q.length < 2) return [];

    const users = await this.prisma.user.findMany({
      where: {
        id: { not: userId },
        isVerified: true,
        OR: [
          { name: { contains: q, mode: 'insensitive' } },
          { username: { contains: q, mode: 'insensitive' } },
        ],
      },
      orderBy: [{ name: 'asc' }, { username: 'asc' }],
      take: limit,
      select: {
        id: true,
        name: true,
        username: true,
        settings: { select: { publicProfile: true } },
        _count: {
          select: { userBooks: { where: { status: ReadingStatus.READ } } },
        },
      },
    });
    if (users.length === 0) return [];

    // Follows run from sender (the follower) to receiver (the followed).
    // PENDING rows are follow requests to private profiles.
    const ids = users.map((u) => u.id);
    const links = await this.prisma.friendship.findMany({
      where: {
        OR: [
          { senderId: userId, receiverId: { in: ids } },
          { receiverId: userId, senderId: { in: ids } },
        ],
      },
      select: { senderId: true, receiverId: true, status: true, kind: true },
    });
    const following = new Set(
      links
        .filter((l) => l.senderId === userId && l.status === 'ACCEPTED')
        .map((l) => l.receiverId),
    );
    const requested = new Set(
      links
        .filter(
          (l) =>
            l.senderId === userId && l.status === 'PENDING' && l.kind === 'FOLLOW',
        )
        .map((l) => l.receiverId),
    );
    const visible = await visibleUserIds(this.prisma, userId, ids);
    const followers = new Set(
      links
        .filter((l) => l.receiverId === userId && l.status === 'ACCEPTED')
        .map((l) => l.senderId),
    );

    return users.map((u) => ({
      id: u.id,
      name: u.name || u.username || 'Reader',
      username: u.username,
      // Hidden for private accounts the viewer is not approved to see
      booksRead: visible.has(u.id) ? u._count.userBooks : null,
      isPrivate: u.settings?.publicProfile === false,
      isFollowing: following.has(u.id),
      isRequested: requested.has(u.id),
      followsYou: followers.has(u.id),
    }));
  }

  @InvalidatesUsers((followerId: string, targetId: string) => [followerId, targetId])
  async followUser(followerId: string, targetId: string) {
    if (followerId === targetId) {
      throw new BadRequestException('You cannot follow yourself');
    }

    const target = await this.prisma.user.findUnique({
      where: { id: targetId },
      select: { id: true },
    });
    if (!target) throw new NotFoundException('User not found');
    const targetSettings = await this.ensureSettings(targetId);
    const existingConnection = await this.prisma.friendship.findFirst({
      where: {
        status: 'ACCEPTED',
        OR: [
          { senderId: followerId, receiverId: targetId },
          { senderId: targetId, receiverId: followerId },
        ],
      },
    });
    if (
      targetSettings.whoCanFollow === FollowPermission.NOBODY ||
      (targetSettings.whoCanFollow === FollowPermission.FRIENDS_ONLY &&
        !existingConnection)
    ) {
      throw new BadRequestException('This user is not accepting new followers');
    }

    const existing = await this.prisma.friendship.findUnique({
      where: {
        senderId_receiverId: {
          senderId: followerId,
          receiverId: targetId,
        },
      },
    });

    if (existing?.status === 'PENDING' && existing.kind === 'FRIEND') {
      throw new ConflictException('A friend request is already pending with this user');
    }
    // Already following, or a follow request is already waiting: nothing to write
    if (existing?.status === 'ACCEPTED' || existing?.status === 'PENDING') {
      return {
        success: true,
        status: existing.status,
        message: `Follow status for user ${targetId}: ${existing.status}`,
      };
    }

    // A private profile receives a follow request that it must accept first
    const isPrivate = !targetSettings.publicProfile;
    const status = isPrivate ? 'PENDING' : 'ACCEPTED';

    await this.prisma.friendship.upsert({
      where: {
        senderId_receiverId: {
          senderId: followerId,
          receiverId: targetId,
        },
      },
      update: { status, kind: 'FOLLOW' },
      create: {
        senderId: followerId,
        receiverId: targetId,
        status,
        kind: 'FOLLOW',
      },
    });

    await this.notifications.notify(targetId, {
      type: 'follow',
      actorName: await this.displayName(followerId),
      action: isPrivate ? 'requested to follow you' : 'started following you',
      // Follow / unfollow / follow again shouldn't spam the other person
      dedupeMinutes: 60,
    });

    return {
      success: true,
      status,
      message: `Followed user ${targetId}`,
    };
  }

  /** Incoming follow requests waiting on the current (private) user. */
  async getFollowRequests(userId: string) {
    const requests = await this.prisma.friendship.findMany({
      where: { receiverId: userId, status: 'PENDING', kind: 'FOLLOW' },
      orderBy: { createdAt: 'desc' },
      take: 100,
      include: {
        sender: { select: { id: true, name: true, username: true } },
      },
    });

    return requests.map((request) => ({
      id: request.id,
      createdAt: request.createdAt.toISOString(),
      user: {
        id: request.sender.id,
        name: request.sender.name || request.sender.username || 'Reader',
        username: request.sender.username,
      },
    }));
  }

  @InvalidatesUsers((userId: string) => [userId])
  async acceptFollowRequest(userId: string, requestId: string) {
    const request = await this.prisma.friendship.findUnique({
      where: { id: requestId },
    });
    if (
      !request ||
      request.receiverId !== userId ||
      request.status !== 'PENDING' ||
      request.kind !== 'FOLLOW'
    ) {
      throw new NotFoundException('Follow request not found');
    }

    await this.prisma.friendship.update({
      where: { id: requestId },
      data: { status: 'ACCEPTED' },
    });

    await this.notifications.notify(request.senderId, {
      type: 'follow',
      actorName: await this.displayName(userId),
      action: 'accepted your follow request',
    });

    return { success: true, status: 'ACCEPTED' };
  }

  /** Declining removes the request, so the requester may ask again later. */
  @InvalidatesUsers((userId: string) => [userId])
  async declineFollowRequest(userId: string, requestId: string) {
    const result = await this.prisma.friendship.deleteMany({
      where: { id: requestId, receiverId: userId, status: 'PENDING', kind: 'FOLLOW' },
    });
    if (!result.count) throw new NotFoundException('Follow request not found');
    return { success: true, status: 'DECLINED' };
  }

  private async displayName(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, username: true, email: true },
    });
    return user?.name || user?.username || user?.email || 'Someone';
  }

  @InvalidatesUsers((followerId: string, targetId: string) => [followerId, targetId])
  async unfollowUser(followerId: string, targetId: string) {
    await this.prisma.friendship.deleteMany({
      where: {
        senderId: followerId,
        receiverId: targetId,
      },
    });

    return { success: true, message: `Unfollowed user ${targetId}` };
  }

  async getReadingGoalStats(userId: string, year: number) {
    const startDate = new Date(`${year}-01-01T00:00:00.000Z`);
    const endDate = new Date(`${year}-12-31T23:59:59.999Z`);

    const booksRead = await this.prisma.userBook.count({
      where: {
        userId,
        status: 'READ',
        OR: [
          { finishedAt: { gte: startDate, lte: endDate } },
          { finishedAt: null, updatedAt: { gte: startDate, lte: endDate } },
        ],
      },
    });

    const targetBooks = 60;

    return {
      year,
      booksRead,
      targetBooks,
    };
  }

  // The reader's pinned favorites, newest first. They are chosen explicitly
  // (see addFavoriteBook), not guessed from what was read.
  async getFavoriteBooks(userId: string) {
    const favorites = await this.prisma.userBook.findMany({ where: { userId, isFavorite: true }, include: { book: true }, orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }] });
    return favorites.map((item) => ({ id: item.book.id, title: item.book.title, author: item.book.author, coverUrl: item.book.coverImage, genre: item.book.genre, status: item.status, isFavorite: item.isFavorite, coverGradient: 'from-[#8B4513] to-[#5C2E0B]' }));
  }
  @InvalidatesUsers((userId: string) => [userId])
  async addFavoriteBook(userId: string, bookId: string) {
    if (typeof bookId !== 'string' || !bookId.trim()) throw new BadRequestException('bookId is required');
    const book = await this.prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
    if (!book) throw new NotFoundException('Book not found');
    await this.prisma.userBook.upsert({ where: { userId_bookId: { userId, bookId } }, update: { isFavorite: true }, create: { userId, bookId, isFavorite: true } });
    return { success: true };
  }
  @InvalidatesUsers((userId: string) => [userId])
  async removeFavoriteBook(userId: string, bookId: string) {
    await this.prisma.userBook.updateMany({ where: { userId, bookId }, data: { isFavorite: false } });
    return { success: true };
  }

  async getUserDiary(userId: string) {
    const userBooks = await this.prisma.userBook.findMany({
      where: {
        userId,
        status: ReadingStatus.READ, // 👈 Ensures WANT_TO_READ items don't contaminate the diary
      },
      include: { book: true },
    });

    // Group by the date the book was actually read (users can backdate books
    // they read before joining); fall back to the last update for old rows.
    const readDate = (ub: (typeof userBooks)[number]) =>
      ub.finishedAt ?? ub.updatedAt;
    userBooks.sort((a, b) => readDate(b).getTime() - readDate(a).getTime());

    const currentYear = new Date().getFullYear();

    const reviews = await this.prisma.review.findMany({
      where: { userId, bookId: { in: userBooks.map((ub) => ub.bookId) } },
    });
    const reviewByBook = new Map(reviews.map((r) => [r.bookId, r]));

    const grouped: Record<string, any[]> = {};
    for (const ub of userBooks) {
      const review = reviewByBook.get(ub.bookId);
      const date = readDate(ub);
      const dateLabel = date
        .toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
          ...(date.getFullYear() !== currentYear
            ? { year: 'numeric' as const }
            : {}),
        })
        .toUpperCase();

      if (!grouped[dateLabel]) {
        grouped[dateLabel] = [];
      }
      grouped[dateLabel].push({
        id: ub.id,
        title: ub.book?.title || 'Untitled',
        author: ub.book?.author || 'Unknown Author',
        bookId: ub.bookId,
        rating: review?.rating ?? 0,
        review: review?.content ?? '',
        pages: ub.book?.pageCount ?? null,
        coverUrl: ub.book?.coverImage,
        hasReview: Boolean(review?.content?.trim()),
        coverGradient: 'from-[#8B4513] to-[#5C2E0B]',
      });
    }

    return Object.keys(grouped).map((dateLabel) => ({
      dateLabel,
      books: grouped[dateLabel],
    }));
  }

  async getUserReviews(userId: string) {
    const reviews = await this.prisma.review.findMany({
      where: { userId },
      include: { book: true },
      orderBy: { createdAt: 'desc' },
    });

    return reviews.map((r) => ({
      id: r.id,
      title: r.book?.title || 'Untitled',
      author: r.book?.author || 'Unknown Author',
      rating: r.rating ?? 0,
      dateLabel: new Date(r.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      reviewText: r.content || 'No review text provided.',
      coverUrl: r.book?.coverImage,
      coverGradient: 'from-[#1D2A44] to-[#0F172A]',
    }));
  }

  @InvalidatesUsers((userId: string) => [userId])
  async updateUserBookStatus(
    userId: string,
    bookId: string,
    status: ReadingStatus,
  ) {
    const existing = await this.prisma.userBook.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });

    const userBook = await this.prisma.userBook.upsert({
      where: {
        userId_bookId: { userId, bookId },
      },
      update: {
        status,
        finishedAt: status === ReadingStatus.READ ? new Date() : null,
      },
      create: {
        userId,
        bookId,
        status,
        finishedAt: status === ReadingStatus.READ ? new Date() : null,
      },
      include: { book: true },
    });

    // Log activity when the status actually changes to READING / READ
    if (
      existing?.status !== status &&
      (status === ReadingStatus.READ || status === ReadingStatus.READING)
    ) {
      await this.prisma.activity.create({
        data: {
          userId,
          type: 'LOGGED_BOOK',
          metadata: {
            title: userBook.book.title,
            author: userBook.book.author,
            actionText:
              status === ReadingStatus.READ
                ? 'finished reading'
                : 'started reading',
          },
        },
      });
    }

    if (existing?.status !== status) {
      await this.notifications.bookStatus(userId, status, userBook.book.title);
    }

    return userBook;
  }

  async getCurrentlyReading(userId: string) {
    const userBook = await this.prisma.userBook.findFirst({
      where: { userId, status: 'READING' },
      include: { book: true },
      orderBy: { updatedAt: 'desc' },
    });

    if (!userBook) return null;

    return {
      id: userBook.id,
      status: userBook.status,
      currentPage: userBook.pagesRead || 0,
      totalPages: userBook.book?.pageCount ?? null,
      book: {
        id: userBook.book.id,
        title: userBook.book.title,
        author: userBook.book.author,
        coverImage: userBook.book.coverImage,
        coverUrl: userBook.book.coverImage,
        description: userBook.book.genre
          ? `Genre: ${userBook.book.genre}`
          : 'Keep up your reading momentum!',
      },
    };
  }

  async getNotifications(userId: string) {
    return this.notifications.listAllForUser(userId);
  }

  async markNotificationsRead(userId: string) {
    return this.notifications.markAllRead(userId);
  }

  async markNotificationRead(userId: string, notificationId: string) {
    return this.notifications.markOneRead(userId, notificationId);
  }

  async deleteNotification(userId: string, notificationId: string) {
    return this.notifications.deleteForUser(userId, notificationId);
  }

  // No book is this long. Anything above it is a typo, and would swamp the
  // weekly pages stat.
  static readonly MAX_PAGE_NUMBER = 20000;
  // A single save may move a book forward this far without an explicit
  // confirmation from the reader (the app asks first above 500)
  static readonly LARGE_JUMP_PAGES = 1000;

  @InvalidatesUsers((userId: string) => [userId])
  async updateReadingProgress(
    userId: string,
    bookId: string,
    pagesRead: number,
    status?: ReadingStatus,
    confirmLargeJump = false,
  ) {
    if (!Number.isInteger(pagesRead) || pagesRead < 0) {
      throw new BadRequestException(
        'Pages read must be a whole number of 0 or more.',
      );
    }
    if (pagesRead > UsersService.MAX_PAGE_NUMBER) {
      throw new BadRequestException(
        `Page ${pagesRead} is too large. No book has that many pages.`,
      );
    }

    // A reader can never have read more pages than the book actually has
    const bookInfo = await this.prisma.book.findUnique({
      where: { id: bookId },
      select: { pageCount: true },
    });
    if (!bookInfo) {
      throw new NotFoundException('Book not found');
    }
    const totalPages = bookInfo.pageCount;
    // Unknown page count: nothing to check the entry against
    if (totalPages && pagesRead > totalPages) {
      throw new BadRequestException(
        `This book has only ${totalPages} pages, so you can't log page ${pagesRead}.`,
      );
    }

    const finalStatus: ReadingStatus = status ?? ReadingStatus.READING;
    const isFinished = finalStatus === ReadingStatus.READ;

    const existing = await this.prisma.userBook.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });

    const jump = pagesRead - (existing?.pagesRead ?? 0);
    if (jump > UsersService.LARGE_JUMP_PAGES && !confirmLargeJump) {
      throw new BadRequestException({
        code: 'LARGE_PROGRESS_JUMP',
        message: `That moves you ${jump} pages ahead. Confirm the page number to save it.`,
      });
    }

    const userBook = await this.prisma.userBook.upsert({
      where: { userId_bookId: { userId, bookId } },
      update: {
        pagesRead,
        status: finalStatus,
        finishedAt: isFinished ? new Date() : null,
      },
      create: {
        userId,
        bookId,
        pagesRead,
        status: finalStatus,
        startedAt: new Date(),
        finishedAt: isFinished ? new Date() : null,
      },
      include: { book: true },
    });

    // Log one "finished" activity when a book transitions to READ
    if (isFinished && existing?.status !== ReadingStatus.READ) {
      await this.prisma.activity.create({
        data: {
          userId,
          type: 'LOGGED_BOOK',
          metadata: {
            title: userBook.book.title,
            author: userBook.book.author,
            actionText: 'finished reading',
          },
        },
      });
    }

    // Notify when a book is newly started or finished (not on every page save)
    if (!existing || existing.status !== finalStatus) {
      await this.notifications.bookStatus(
        userId,
        finalStatus,
        userBook.book.title,
      );
    }

    return userBook;
  }
}
