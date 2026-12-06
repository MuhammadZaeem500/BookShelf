import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
  HttpException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { FollowPermission, ReadingStatus } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { NotificationsService } from '../notifications/notifications.service';

// Total used (and shown in the UI) when a book has no stored page count.
export const DEFAULT_PAGE_COUNT = 300;

export const DEFAULT_NOTIFICATION_SETTINGS = {
  newFollowers: true,
  friendActivity: true,
  bookRecommendations: true,
  reviewLikesComments: true,
  emailNotifications: false,
} as const;

@Injectable()
export class UsersService {
  constructor(
    private prisma: PrismaService,
    private notifications: NotificationsService,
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

  async getUserStats(userId: string) {
    const [booksRead, reading, wantToRead, reviews, followers, following] =
      await Promise.all([
        this.prisma.userBook.count({ where: { userId, status: 'READ' } }),
        this.prisma.userBook.count({ where: { userId, status: 'READING' } }),
        this.prisma.userBook.count({
          where: { userId, status: 'WANT_TO_READ' },
        }),
        this.prisma.review.count({ where: { userId } }),
        this.prisma.friendship.count({
          where: { receiverId: userId, status: 'ACCEPTED' },
        }),
        this.prisma.friendship.count({
          where: { senderId: userId, status: 'ACCEPTED' },
        }),
      ]);

    return {
      booksRead,
      reading,
      wantToRead,
      reviews,
      followers,
      following,
      friends: followers + following,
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
      include: { book: true, user: { select: { name: true, username: true } } },
    });
    if (!card || !card.isPublic) throw new NotFoundException('Share card not found.');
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
            email: true,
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
            email: true,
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
    const users = await this.prisma.user.findMany({
      where: { id: { not: userId } },
      take: 5,
      select: {
        id: true,
        name: true,
        username: true,
        _count: { select: { userBooks: true } },
      },
    });

    return users.map((u) => ({
      id: u.id,
      name: u.name || u.username || 'Anonymous Reader',
      username: u.username,
      mutualCount: 0,
      booksCount: u._count.userBooks,
      isFollowing: false,
    }));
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
        _count: {
          select: { userBooks: { where: { status: ReadingStatus.READ } } },
        },
      },
    });
    if (users.length === 0) return [];

    // Follows run from sender (the follower) to receiver (the followed)
    const ids = users.map((u) => u.id);
    const links = await this.prisma.friendship.findMany({
      where: {
        status: 'ACCEPTED',
        OR: [
          { senderId: userId, receiverId: { in: ids } },
          { receiverId: userId, senderId: { in: ids } },
        ],
      },
      select: { senderId: true, receiverId: true },
    });
    const following = new Set(
      links.filter((l) => l.senderId === userId).map((l) => l.receiverId),
    );
    const followers = new Set(
      links.filter((l) => l.receiverId === userId).map((l) => l.senderId),
    );

    return users.map((u) => ({
      id: u.id,
      name: u.name || u.username || 'Reader',
      username: u.username,
      booksRead: u._count.userBooks,
      isFollowing: following.has(u.id),
      followsYou: followers.has(u.id),
    }));
  }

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

    const alreadyFollowing = await this.prisma.friendship.findUnique({
      where: {
        senderId_receiverId: {
          senderId: followerId,
          receiverId: targetId,
        },
      },
    });

    await this.prisma.friendship.upsert({
      where: {
        senderId_receiverId: {
          senderId: followerId,
          receiverId: targetId,
        },
      },
      update: { status: 'ACCEPTED' },
      create: {
        senderId: followerId,
        receiverId: targetId,
        status: 'ACCEPTED',
      },
    });

    if (alreadyFollowing?.status !== 'ACCEPTED') {
      const follower = await this.prisma.user.findUnique({
        where: { id: followerId },
        select: { name: true, username: true, email: true },
      });
      await this.notifications.notify(targetId, {
        type: 'follow',
        actorName:
          follower?.name || follower?.username || follower?.email || 'Someone',
        action: 'started following you',
        // Follow / unfollow / follow again shouldn't spam the other person
        dedupeMinutes: 60,
      });
    }

    return { success: true, message: `Followed user ${targetId}` };
  }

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
  async addFavoriteBook(userId: string, bookId: string) {
    if (typeof bookId !== 'string' || !bookId.trim()) throw new BadRequestException('bookId is required');
    const book = await this.prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
    if (!book) throw new NotFoundException('Book not found');
    await this.prisma.userBook.upsert({ where: { userId_bookId: { userId, bookId } }, update: { isFavorite: true }, create: { userId, bookId, isFavorite: true } });
    return { success: true };
  }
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
        pages: ub.book?.pageCount || DEFAULT_PAGE_COUNT,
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
      totalPages: userBook.book?.pageCount || DEFAULT_PAGE_COUNT,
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

  async updateReadingProgress(
    userId: string,
    bookId: string,
    pagesRead: number,
    status?: ReadingStatus,
  ) {
    if (!Number.isInteger(pagesRead) || pagesRead < 0) {
      throw new BadRequestException(
        'Pages read must be a whole number of 0 or more.',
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
    const totalPages = bookInfo.pageCount || DEFAULT_PAGE_COUNT;
    if (pagesRead > totalPages) {
      throw new BadRequestException(
        `This book has only ${totalPages} pages, so you can't log page ${pagesRead}.`,
      );
    }

    const finalStatus: ReadingStatus = status ?? ReadingStatus.READING;
    const isFinished = finalStatus === ReadingStatus.READ;

    const existing = await this.prisma.userBook.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });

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
