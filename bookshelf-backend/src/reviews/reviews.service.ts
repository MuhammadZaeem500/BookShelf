import {
  Injectable,
  NotFoundException,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityFeedService } from '../activity-feed/activity-feed.service';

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
  ) {}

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
        book = await this.prisma.book.findUnique({ where: { id: targetBookId } });
      }

      const targetStatus = dto.status || ReadingStatus.WANT_TO_READ;

      // 2. Upsert the UserBook relationship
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

      return { message: 'Book logged successfully', review };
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

  async getCurrentlyReading(userId: string) {
    return this.prisma.userBook.findFirst({
      where: {
        userId,
        status: ReadingStatus.READING,
      },
      include: {
        book: true,
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

  async getPopularBooks(limit = 6) {
    const popular = await this.prisma.userBook.groupBy({
      by: ['bookId'],
      _count: {
        id: true,
      },
      orderBy: {
        _count: {
          id: 'desc',
        },
      },
      take: limit,
    });

    const bookIds = popular.map((p) => p.bookId);

    const books = await this.prisma.book.findMany({
      where: { id: { in: bookIds } },
    });

    return popular.map((item) => {
      const book = books.find((b) => b.id === item.bookId);
      return {
        id: item.bookId,
        title: book?.title || 'Unknown Title',
        author: book?.author || 'Unknown Author',
        logCount: item._count.id,
      };
    });
  }
}