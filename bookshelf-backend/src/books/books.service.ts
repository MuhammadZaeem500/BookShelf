import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { ReadingStatus } from '@prisma/client';
import { ActivityFeedService } from '../activity-feed/activity-feed.service';

@Injectable()
export class BooksService {
  constructor(
    private prisma: PrismaService,
    private readonly activityFeedService: ActivityFeedService,
    @InjectQueue('bookshelf-jobs') private readonly jobsQueue: Queue,
  ) {}

  async addBookToUser(
    userId: string,
    dto: {
      title: string;
      author: string;
      isbn?: string;
      coverImage?: string;
      genre?: string;
      status?: ReadingStatus;
    },
  ) {
    let book;
    let isNewBook = false;

    if (dto.isbn) {
      book = await this.prisma.book.findFirst({ where: { isbn: dto.isbn } });
    }

    if (!book) {
      book = await this.prisma.book.create({
        data: {
          title: dto.title,
          author: dto.author,
          isbn: dto.isbn,
          coverImage: dto.coverImage,
          genre: dto.genre,
        },
      });
      isNewBook = true;
    }

    const status = dto.status || ReadingStatus.WANT_TO_READ;

    const userBook = await this.prisma.userBook.upsert({
      where: {
        userId_bookId: {
          userId,
          bookId: book.id,
        },
      },
      update: {
        status,
      },
      create: {
        userId,
        bookId: book.id,
        status,
      },
      include: {
        book: true,
      },
    });

    if (isNewBook) {
      await this.jobsQueue.add(
        'book-created',
        {
          bookId: book.id,
          title: book.title,
          author: book.author,
          userId,
        },
        {
          attempts: 3,
          backoff: { type: 'exponential', delay: 1000 },
          removeOnComplete: true,
        },
      );
    }

    // Log activity dynamically based on status (e.g., Want to Read vs Finished Reading)
    const actionText =
      status === ReadingStatus.READ
        ? 'finished reading'
        : status === ReadingStatus.READING
        ? 'started reading'
        : 'added to want to read';

    await this.activityFeedService.logActivity(userId, 'LOGGED_BOOK', {
      title: book.title,
      author: book.author,
      actionText,
    });

    return userBook;
  }

  async getUserBookshelf(userId: string) {
    return this.prisma.userBook.findMany({
      where: {
        userId,
        status: {
          not: ReadingStatus.WANT_TO_READ,
        },
      },
      include: {
        book: true,
      },
    });
  }

  async searchBooks(params: { genre?: string; query?: string }) {
    const { genre, query } = params;
    const whereCondition: any = {};

    if (genre) {
      whereCondition.genre = { equals: genre, mode: 'insensitive' };
    }

    if (query) {
      whereCondition.OR = [
        { title: { contains: query, mode: 'insensitive' } },
        { author: { contains: query, mode: 'insensitive' } },
      ];
    }

    return this.prisma.book.findMany({
      where: whereCondition,
      take: 20,
    });
  }

  async getAvailableGenres() {
    const books = await (this.prisma.book as any).findMany({
      where: {
        genre: { not: null },
      },
      select: {
        genre: true,
      },
      distinct: ['genre'],
    });

    return books
      .map((b: any) => b.genre)
      .filter((g: any): g is string => Boolean(g));
  }

  async getWantToRead(userId: string, take: number = 3) {
    const whereCondition = {
      userId,
      status: ReadingStatus.WANT_TO_READ,
    };

    const totalCount = await this.prisma.userBook.count({
      where: whereCondition,
    });

    const resolvedTake = take && take > 0 ? take : undefined;

    const userBooks = await this.prisma.userBook.findMany({
      where: whereCondition,
      take: resolvedTake,
      orderBy: { createdAt: 'desc' },
      include: { book: true },
    });

    const books = userBooks.map((item) => ({
      id: item.book.id,
      title: item.book.title,
      author: item.book.author,
      coverUrl: item.book.coverImage,
      coverGradient: 'from-[#C85A2B] to-[#1A1817]',
    }));

    return {
      totalCount,
      books,
    };
  }

  async removeUserBook(userId: string, bookId: string) {
    const userBook = await this.prisma.userBook.findFirst({
      where: {
        userId,
        bookId,
      },
    });

    if (!userBook) {
      throw new NotFoundException('Book not found in user library');
    }

    return this.prisma.userBook.delete({
      where: {
        id: userBook.id,
      },
    });
  }

  async getRecentReading(userId: string, limit: number = 5) {
    const userBooks = await this.prisma.userBook.findMany({
      where: {
        userId,
        status: 'READ',
      },
      include: {
        book: true,
      },
      orderBy: {
        updatedAt: 'desc',
      },
      take: limit,
    });

    return userBooks.map((ub) => ({
      id: ub.id,
      title: ub.book?.title || 'Untitled',
      author: ub.book?.author || 'Unknown Author',
      rating: 5,
      dateLabel: new Date(ub.updatedAt).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      }),
      coverGradient: 'from-[#8B4513] to-[#5C2E0B]',
    }));
  }

  async advancedSearch(params: {
    query?: string;
    title?: string;
    author?: string;
    genre?: string;
    releaseDate?: string;
    language?: string;
    isbn?: string;
    page: number;
    limit: number;
  }) {
    const {
      query,
      title,
      author,
      genre,
      releaseDate,
      language,
      isbn,
      page,
      limit,
    } = params;
    const skip = (page - 1) * limit;

    const andConditions: any[] = [];

    if (query) {
      await this.prisma.searchLog
        .create({
          data: { query: query.trim() },
        })
        .catch((err) => {
          console.error('FAILED TO LOG SEARCH:', err);
        });

      andConditions.push({
        OR: [
          { title: { contains: query, mode: 'insensitive' } },
          { author: { contains: query, mode: 'insensitive' } },
          { isbn: { contains: query, mode: 'insensitive' } },
        ],
      });
    }

    if (title)
      andConditions.push({ title: { contains: title, mode: 'insensitive' } });
    if (author)
      andConditions.push({ author: { contains: author, mode: 'insensitive' } });
    if (genre)
      andConditions.push({ genre: { contains: genre, mode: 'insensitive' } });
    if (language)
      andConditions.push({
        language: { equals: language, mode: 'insensitive' },
      });
    if (isbn)
      andConditions.push({ isbn: { contains: isbn, mode: 'insensitive' } });

    if (releaseDate) {
      const parsedDate = new Date(releaseDate);
      if (!isNaN(parsedDate.getTime())) {
        andConditions.push({ releaseDate: { gte: parsedDate } });
      }
    }

    const where = andConditions.length > 0 ? { AND: andConditions } : {};

    const [books, total] = await Promise.all([
      this.prisma.book.findMany({
        where,
        skip,
        take: Number(limit),
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      data: books,
      meta: {
        total,
        page: Number(page),
        lastPage: Math.ceil(total / limit),
      },
    };
  }

  async getTrendingSearches() {
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const trending = await this.prisma.searchLog.groupBy({
      by: ['query'],
      where: {
        createdAt: { gte: sevenDaysAgo },
      },
      _count: {
        query: true,
      },
      orderBy: {
        _count: {
          query: 'desc',
        },
      },
      take: 5,
    });

    return trending.map((item) => item.query);
  }

  async clearTrendingSearches() {
    return this.prisma.searchLog.deleteMany({});
  }

  async searchPenguinBooks(query: string) {
    try {
      const baseUrl =
        'https://api.penguinrandomhouse.com/resources/v2/title/domains/PRH.US/titles';

      const params = new URLSearchParams({
        start: '0',
        max: '10',
        expandLevel: '1',
        search: query,
        api_key: process.env.PRH_API_KEY || '',
      });

      const response = await fetch(`${baseUrl}?${params.toString()}`, {
        headers: {
          Accept: 'application/json',
          'User-Agent': 'BookShelf-App/1.0',
        },
      });

      if (!response.ok) {
        console.error(`PRH API returned status ${response.status}`);
        return [];
      }

      const data = await response.json();
      const titles = data?.data?.titles || [];

      return titles.map((item: any) => ({
        id: item.isbn || item.workId?.toString() || Math.random().toString(),
        title: item.titleauth || item.subauth || 'Untitled Book',
        author: item.author || 'Unknown Author',
        publisher: item.imprint || 'Penguin Random House',
        publishedDate: item.onsaledate || '',
        description: item.blurb || '',
        coverImage: item.isbn
          ? `https://images.penguinrandomhouse.com/cover/${item.isbn}`
          : '',
        isbn: item.isbn || '',
        genre: item.customSubjectCategory || 'General',
      }));
    } catch (error) {
      console.error('PRH API internal error:', error);
      return [];
    }
  }

  async getRecommendedBooks(userId: string) {
    const finishedBooks = await this.prisma.userBook.findMany({
      where: { userId, status: 'READ' },
      select: { bookId: true },
    });
    const excludedBookIds = finishedBooks.map((item) => item.bookId);

    return this.prisma.book.findMany({
      where: {
        id: {
          notIn: excludedBookIds,
        },
      },
      take: 10,
    });
  }
}