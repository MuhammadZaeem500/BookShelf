import {
  Injectable,
  NotFoundException,
  InternalServerErrorException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ReadingStatus } from '@prisma/client';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        username: true,
        bio: true,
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
    },
  ) {
    try {
      const dataToUpdate: Record<string, any> = {};

      if (dto.name !== undefined) dataToUpdate.name = dto.name;
      if (dto.username !== undefined) dataToUpdate.username = dto.username;
      if (dto.bio !== undefined) dataToUpdate.bio = dto.bio;
      if (dto.location !== undefined) dataToUpdate.location = dto.location;
      if (dto.email !== undefined) dataToUpdate.email = dto.email;

      return await this.prisma.user.update({
        where: { id },
        data: dataToUpdate,
      });
    } catch (error) {
      console.error('Prisma Profile Update Error:', error);
      throw new InternalServerErrorException('Could not update user profile');
    }
  }

  async getWeeklyStats(userId: string) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const [booksFinished, reviewsWritten, userBooks] = await Promise.all([
      this.prisma.userBook.count({
        where: { userId, status: 'READ', updatedAt: { gte: sevenDaysAgo } },
      }),
      this.prisma.review.count({
        where: { userId, createdAt: { gte: sevenDaysAgo } },
      }),
      this.prisma.userBook.findMany({
        where: { userId, updatedAt: { gte: sevenDaysAgo } },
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

  async followUser(followerId: string, targetId: string) {
    if (followerId === targetId) {
      throw new BadRequestException('You cannot follow yourself');
    }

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
        updatedAt: {
          gte: startDate,
          lte: endDate,
        },
      },
    });

    const targetBooks = 60;

    return {
      year,
      booksRead,
      targetBooks,
    };
  }

  async getFavoriteBooks(userId: string) {
    const favorites = await this.prisma.userBook.findMany({
      where: {
        userId,
        status: 'READ',
      },
      include: { book: true },
      take: 4,
      orderBy: { updatedAt: 'desc' },
    });

    return favorites.map((fav) => ({
      id: fav.book.id,
      title: fav.book.title,
      author: fav.book.author,
      coverGradient: 'from-[#8B4513] to-[#5C2E0B]',
    }));
  }

  async getUserDiary(userId: string) {
    const userBooks = await this.prisma.userBook.findMany({
      where: {
        userId,
        status: ReadingStatus.READ, // 👈 Ensures WANT_TO_READ items don't contaminate the diary
      },
      include: { book: true },
      orderBy: { updatedAt: 'desc' },
    });

    const grouped: Record<string, any[]> = {};
    for (const ub of userBooks) {
      const dateLabel = new Date(ub.updatedAt)
        .toLocaleDateString('en-US', {
          month: 'long',
          day: 'numeric',
        })
        .toUpperCase();

      if (!grouped[dateLabel]) {
        grouped[dateLabel] = [];
      }
      grouped[dateLabel].push({
        id: ub.id,
        title: ub.book?.title || 'Untitled',
        author: ub.book?.author || 'Unknown Author',
        rating: 5,
        pages: ub.book?.pageCount || 300,
        hasReview: false,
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
      rating: r.rating || 5,
      dateLabel: new Date(r.createdAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      reviewText: r.content || 'No review text provided.',
      coverGradient: 'from-[#1D2A44] to-[#0F172A]',
    }));
  }

  async updateUserBookStatus(
    userId: string,
    bookId: string,
    status: ReadingStatus,
  ) {
    return this.prisma.userBook.upsert({
      where: {
        userId_bookId: { userId, bookId },
      },
      update: { status },
      create: {
        userId,
        bookId,
        status,
      },
    });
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
      totalPages: userBook.book?.pageCount || 300,
      book: {
        id: userBook.book.id,
        title: userBook.book.title,
        author: userBook.book.author,
        description: userBook.book.genre
          ? `Genre: ${userBook.book.genre}`
          : 'Keep up your reading momentum!',
      },
    };
  }

  async getNotifications(userId: string) {
    const notifications = await this.prisma.notification.findMany({
      where: {
        userId,
        unread: true, // 👈 This ensures only unread notifications are returned from the database
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });

    return notifications.map((n) => ({
      id: n.id,
      type: n.type as 'like' | 'follow' | 'read',
      user: n.actorName,
      action: n.action,
      target: n.target || undefined,
      time: new Date(n.createdAt).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      }),
      unread: n.unread,
    }));
  }

  async markNotificationsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, unread: true },
      data: { unread: false },
    });

    return { success: true, message: 'Notifications marked as read' };
  }

  async updateReadingProgress(
    userId: string,
    bookId: string,
    pagesRead: number,
  ) {
    return this.prisma.userBook.upsert({
      where: {
        userId_bookId: { userId, bookId },
      },
      update: {
        pagesRead,
      },
      create: {
        userId,
        bookId,
        pagesRead,
        status: 'READING',
      },
      include: { book: true },
    });
  }
}
