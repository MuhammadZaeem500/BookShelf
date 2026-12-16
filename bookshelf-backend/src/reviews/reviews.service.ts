import { isValidRating, RATING_ERROR } from './rating';
import { CacheService } from '../cache/cache.service';
import { InvalidatesUsers } from '../cache/invalidates-users.decorator';
import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityFeedService } from '../activity-feed/activity-feed.service';
import { NotificationsService } from '../notifications/notifications.service';

// Matches readers whose account is public (no settings row means public)
const PUBLIC_READER_FILTER = {
  OR: [{ settings: null }, { settings: { publicProfile: true } }],
};

export enum ReadingStatus {
  WANT_TO_READ = 'WANT_TO_READ',
  READING = 'READING',
  READ = 'READ',
}

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly activityFeedService: ActivityFeedService,
    private readonly notifications: NotificationsService,
    private readonly cache: CacheService = CacheService.disabled(),
  ) {}

  @InvalidatesUsers((userId: string) => [userId])
  async logBookWithReview(
    userId: string,
    dto: {
      bookId?: string;
      title?: string;
      author?: string;
      status?: ReadingStatus;
      rating?: number;
      content?: string;
    },
  ) {
    try {
      this.assertValidRating(dto.rating);

      let targetBookId = dto.bookId;
      let book: any;

      // 1. Resolve or create the book by title/author if bookId is missing
      if (!targetBookId) {
        if (!dto.title) {
          throw new BadRequestException('Either bookId or title is required.');
        }

        const cleanTitle = dto.title.trim();
        const cleanAuthor = dto.author?.trim() || 'Unknown Author';

        book = await this.prisma.book.findFirst({
          where: {
            title: {
              equals: cleanTitle,
              mode: 'insensitive',
            },
          },
        });

        if (!book) {
          book = await this.prisma.book.create({
            data: {
              title: cleanTitle,
              author: cleanAuthor,
            },
          });
        }

        targetBookId = book.id;
      } else {
        book = await this.prisma.book.findUnique({
          where: { id: targetBookId },
        });
      }

      const targetStatus = dto.status || ReadingStatus.WANT_TO_READ;

      // 2. Upsert the UserBook relationship
      const previous = await this.prisma.userBook.findUnique({
        where: { userId_bookId: { userId, bookId: targetBookId } },
      });

      await this.prisma.userBook.upsert({
        where: {
          userId_bookId: { userId, bookId: targetBookId },
        },
        update: {
          status: targetStatus,
          finishedAt: targetStatus === ReadingStatus.READ ? new Date() : null,
        },
        create: {
          userId,
          bookId: targetBookId,
          status: targetStatus,
          finishedAt: targetStatus === ReadingStatus.READ ? new Date() : null,
        },
      });

      let review = null;

      // 3. Create or update review if content or rating is provided
      if (dto.content || dto.rating) {
        const existingReview = await this.prisma.review.findFirst({
          where: { userId, bookId: targetBookId },
        });

        if (existingReview) {
          review = await this.prisma.review.update({
            where: { id: existingReview.id },
            data: { content: dto.content, rating: dto.rating },
          });
        } else {
          review = await this.prisma.review.create({
            data: {
              userId,
              bookId: targetBookId,
              content: dto.content || '',
              rating: dto.rating || 5,
            },
          });
        }

        // 4. Log Review Activity
        await this.activityFeedService.logActivity(userId, 'REVIEW_ADDED', {
          title: book?.title || 'Untitled',
          author: book?.author || 'Unknown',
          actionText: 'reviewed',
          rating: review.rating,
          review: review.content,
        });
      } else if (targetStatus === ReadingStatus.READ) {
        // Log Finished Reading Activity if marked as read without a review
        await this.activityFeedService.logActivity(userId, 'LOGGED_BOOK', {
          title: book?.title || 'Untitled',
          author: book?.author || 'Unknown',
          actionText: 'finished reading',
        });
      }

      // 5. Notifications
      const title = book?.title || 'Untitled';
      if (!previous || previous.status !== targetStatus) {
        await this.notifications.bookStatus(userId, targetStatus, title);
      }
      if (review) {
        await this.notifications.notify(userId, {
          type: 'review',
          actorName: 'You',
          action: 'reviewed',
          target: title,
          dedupeMinutes: 1,
        });
      }

      const stats = await this.getBookRatingStats(targetBookId);

      return { message: 'Book logged successfully', review, ...stats };
    } catch (error) {
      console.error('ERROR IN LOG_BOOK_WITH_REVIEW:', error);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(
        error instanceof Error ? error.message : 'Failed to log review',
      );
    }
  }

  private assertValidRating(rating?: number | null) {
    if (rating === undefined || rating === null) return;
    if (!isValidRating(rating)) {
      throw new BadRequestException(RATING_ERROR);
    }
  }

  // Average is always computed across every user's rating for the book, so a
  // newly saved rating is averaged with all the previous ones.
  async getBookRatingStats(bookId: string) {
    const agg = await this.prisma.review.aggregate({
      where: { bookId, rating: { not: null } },
      _avg: { rating: true },
      _count: { rating: true },
    });

    return {
      avgRating: agg._avg.rating,
      ratingCount: agg._count.rating,
    };
  }

  // Create or update the current user's rating/review for a book without
  // touching their reading status (so the diary date does not move).
  @InvalidatesUsers((userId: string) => [userId])
  async saveReview(
    userId: string,
    bookId: string,
    dto: { rating?: number; content?: string },
  ) {
    this.assertValidRating(dto.rating);

    if (dto.rating === undefined && dto.content === undefined) {
      throw new BadRequestException('Provide a rating or review text.');
    }

    const book = await this.prisma.book.findUnique({ where: { id: bookId } });
    if (!book) {
      throw new NotFoundException('Book not found');
    }

    const content = dto.content?.trim();
    if (content && content.length > 500) {
      throw new BadRequestException('Review must be 500 characters or fewer.');
    }

    const existing = await this.prisma.review.findUnique({
      where: { userId_bookId: { userId, bookId } },
    });

    const review = existing
      ? await this.prisma.review.update({
          where: { id: existing.id },
          data: {
            ...(dto.rating !== undefined ? { rating: dto.rating } : {}),
            ...(content !== undefined ? { content } : {}),
          },
        })
      : await this.prisma.review.create({
          data: {
            userId,
            bookId,
            rating: dto.rating ?? null,
            content: content ?? '',
          },
        });

    // Only announce the first review; later edits stay quiet
    if (!existing) {
      await this.activityFeedService.logActivity(userId, 'REVIEW_ADDED', {
        title: book.title,
        author: book.author,
        actionText: 'reviewed',
        rating: review.rating ?? undefined,
        review: review.content || undefined,
      });
    }

    const stats = await this.getBookRatingStats(bookId);
    return { review, ...stats };
  }

  @InvalidatesUsers((userId: string) => [userId])
  async updateReview(userId: string, reviewId: string, content: string) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });

    if (!review || review.userId !== userId) {
      throw new NotFoundException('Review not found or unauthorized');
    }

    return this.prisma.review.update({
      where: { id: reviewId },
      data: { content },
    });
  }

  async getUserLibrary(userId: string) {
    return this.prisma.userBook.findMany({
      where: { userId },
      include: {
        book: {
          include: {
            reviews: { where: { userId } },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getUserDiary(userId: string) {
    return this.prisma.userBook.findMany({
      where: { userId, status: ReadingStatus.READ },
      include: {
        book: {
          include: {
            reviews: { where: { userId } },
          },
        },
      },
      orderBy: { finishedAt: 'desc' },
    });
  }

  // Cached for a minute per reader; progress updates invalidate it
  async getCurrentlyReading(userId: string) {
    return this.cache.getOrSet('currently-reading', 60, () => this.buildCurrentlyReading(userId), userId);
  }

  private async buildCurrentlyReading(userId: string) {
    const userBook = await this.prisma.userBook.findFirst({
      where: {
        userId,
        status: ReadingStatus.READING,
      },
      include: {
        book: true,
      },
      orderBy: { updatedAt: 'desc' },
    });
    if (!userBook) return null;

    // Same progress fields the dashboard reads from /users/me/currently-reading
    return {
      ...userBook,
      currentPage: userBook.pagesRead,
      totalPages: userBook.book.pageCount ?? null,
    };
  }

  // Popular this week is app-wide, so it can't be invalidated per user. It is
  // cached for 5 minutes and is never more than 5 minutes stale.
  async getPopularBooks(limit = 6) {
    const safeLimit = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 50) : 6;
    return this.cache.getOrSet(`popular:${safeLimit}`, 300, () => this.buildPopularBooks(safeLimit));
  }

  private async buildPopularBooks(limit: number) {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    // Score every book by this week's activity across the whole app:
    // finished = 3, reading = 2, review = 2 (+1 for 4-5 stars).
    // Saving a book to a Want to Read list doesn't count: it's a private
    // wishlist, not reading activity, so it must not push a book into the
    // "Popular this week" list.
    const scores = new Map<string, { score: number; users: Set<string> }>();
    const bump = (bookId: string, userId: string, points: number) => {
      const entry = scores.get(bookId) ?? {
        score: 0,
        users: new Set<string>(),
      };
      entry.score += points;
      entry.users.add(userId);
      scores.set(bookId, entry);
    };

    const [userBooks, reviews] = await Promise.all([
      // Private accounts' reading never feeds app-wide popularity
      this.prisma.userBook.findMany({
        where: {
          updatedAt: { gte: sevenDaysAgo },
          status: { not: 'WANT_TO_READ' },
          user: PUBLIC_READER_FILTER,
        },
        select: { bookId: true, userId: true, status: true },
      }),
      this.prisma.review.findMany({
        where: {
          createdAt: { gte: sevenDaysAgo },
          user: PUBLIC_READER_FILTER,
        },
        select: { bookId: true, userId: true, rating: true },
      }),
    ]);

    for (const ub of userBooks) {
      const points = ub.status === ReadingStatus.READ ? 3 : 2;
      bump(ub.bookId, ub.userId, points);
    }
    for (const r of reviews) {
      bump(r.bookId, r.userId, 2 + ((r.rating ?? 0) >= 4 ? 1 : 0));
    }

    const ranked = [...scores.entries()]
      .sort((a, b) => b[1].score - a[1].score)
      .slice(0, limit);

    const bookIds = ranked.map(([id]) => id);
    const [books, ratings] = await Promise.all([
      this.prisma.book.findMany({ where: { id: { in: bookIds } } }),
      this.prisma.review.groupBy({
        by: ['bookId'],
        where: { bookId: { in: bookIds }, rating: { not: null } },
        _avg: { rating: true },
        _count: { _all: true },
      }),
    ]);

    return ranked.map(([bookId, info]) => {
      const book = books.find((b) => b.id === bookId);
      const rating = ratings.find((r) => r.bookId === bookId);
      return {
        id: bookId,
        title: book?.title || 'Unknown Title',
        author: book?.author || 'Unknown Author',
        genre: book?.genre || undefined,
        coverImage: book?.coverImage || undefined,
        coverUrl: book?.coverImage || undefined,
        logCount: info.users.size,
        reviewCount: rating?._count._all ?? 0,
        avgRating: rating?._avg.rating ?? undefined,
        score: info.score,
      };
    });
  }
}
