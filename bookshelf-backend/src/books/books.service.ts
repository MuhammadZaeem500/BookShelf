import { CacheService } from '../cache/cache.service';
import { InvalidatesUsers } from '../cache/invalidates-users.decorator';
import { isValidRating, RATING_ERROR } from '../reviews/rating';
import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { Book, ReadingStatus } from '@prisma/client';
import { ActivityFeedService } from '../activity-feed/activity-feed.service';
import { NotificationsService } from '../notifications/notifications.service';
import { mapPrhTitle } from './prh.mapper';

export interface ExternalBook {
  externalId: string;
  source: 'google_books' | 'open_library';
  title: string;
  subtitle: string | null;
  authors: string[];
  description: string;
  isbn13: string | null;
  isbn10: string | null;
  pageCount: number | null;
  publishedDate: string | null;
  publisher: string | null;
  categories: string[];
  averageRating: number | null;
  coverUrl: string | null;
}

@Injectable()
export class BooksService {
  constructor(
    private prisma: PrismaService,
    private readonly activityFeedService: ActivityFeedService,
    private readonly notifications: NotificationsService,
    @InjectQueue('bookshelf-jobs') private readonly jobsQueue: Queue,
    private readonly cache: CacheService = CacheService.disabled(),
  ) {}

  // Google Books first (with a key), then Open Library. Results are cached in
  // Redis for 30 minutes, keyed by the normalized query. Failures are not
  // cached, so the next request tries again.
  async searchExternalBooks(query: string, maxResults = 20, startIndex = 0) {
    const trimmed = query.trim();
    if (!trimmed) throw new BadRequestException('Search query is required.');
    const take = Math.min(Math.max(Math.trunc(maxResults) || 20, 1), 40);
    const offset = Math.max(Math.trunc(startIndex) || 0, 0);
    const normalized = trimmed.toLowerCase().replace(/\s+/g, ' ');
    return this.cache.getOrSet(
      `external-search:${normalized}:${take}:${offset}`,
      30 * 60,
      () => this.fetchExternalBooks(trimmed, take, offset),
    );
  }

  private async fetchExternalBooks(trimmed: string, take: number, offset: number) {
    const apiKey = process.env.GOOGLE_BOOKS_API_KEY?.trim();
    if (apiKey) {
      try {
        const url = new URL('https://www.googleapis.com/books/v1/volumes');
        url.searchParams.set('q', trimmed);
        url.searchParams.set('maxResults', String(take));
        url.searchParams.set('startIndex', String(offset));
        url.searchParams.set('printType', 'books');
        url.searchParams.set('key', apiKey);
        const response = await fetch(url, { signal: AbortSignal.timeout(8000) });
        if (response.ok) {
          const data = (await response.json()) as {
            totalItems?: number;
            items?: Array<{ id: string; volumeInfo?: Record<string, any> }>;
          };
          return {
            items: (data.items ?? []).map((item) => this.normalizeGoogleBook(item)),
            totalItems: data.totalItems ?? 0,
            source: 'google_books' as const,
          };
        }
      } catch {
        // Open Library below is the fallback when Google is unavailable.
      }
    }

    const openLibraryUrl = new URL('https://openlibrary.org/search.json');
    openLibraryUrl.searchParams.set('q', trimmed);
    openLibraryUrl.searchParams.set('limit', String(take));
    openLibraryUrl.searchParams.set('offset', String(offset));
    try {
      const response = await fetch(openLibraryUrl, { signal: AbortSignal.timeout(8000) });
      if (!response.ok) throw new Error(`Open Library returned ${response.status}`);
      const data = (await response.json()) as { numFound?: number; docs?: Array<Record<string, any>> };
      return {
        items: (data.docs ?? []).map((doc) => this.normalizeOpenLibraryBook(doc)),
        totalItems: data.numFound ?? 0,
        source: 'open_library' as const,
      };
    } catch {
      throw new BadRequestException('External book search is temporarily unavailable.');
    }
  }

  private normalizeGoogleBook(item: { id: string; volumeInfo?: Record<string, any> }): ExternalBook {
    const info = item.volumeInfo ?? {};
    const identifiers = Array.isArray(info.industryIdentifiers) ? info.industryIdentifiers : [];
    const isbn13 = identifiers.find((id: any) => id.type === 'ISBN_13')?.identifier ?? null;
    const isbn10 = identifiers.find((id: any) => id.type === 'ISBN_10')?.identifier ?? null;
    const rawCover = info.imageLinks?.thumbnail ?? info.imageLinks?.smallThumbnail;
    const coverUrl = rawCover
      ? String(rawCover).replace(/^http:\/\//i, 'https://').replace('&edge=curl', '')
      : isbn13 || isbn10
        ? `https://covers.openlibrary.org/b/isbn/${isbn13 || isbn10}-L.jpg?default=false`
        : null;
    return {
      externalId: item.id, source: 'google_books', title: info.title ?? 'Untitled',
      subtitle: info.subtitle ?? null, authors: Array.isArray(info.authors) && info.authors.length ? info.authors : ['Unknown Author'],
      description: info.description ?? '', isbn13, isbn10, pageCount: typeof info.pageCount === 'number' ? info.pageCount : null,
      publishedDate: info.publishedDate ?? null, publisher: info.publisher ?? null,
      categories: Array.isArray(info.categories) ? info.categories : [], averageRating: typeof info.averageRating === 'number' ? info.averageRating : null,
      coverUrl,
    };
  }

  private normalizeOpenLibraryBook(doc: Record<string, any>): ExternalBook {
    const isbn13 = Array.isArray(doc.isbn) ? doc.isbn.find((value: string) => value.length === 13) ?? null : null;
    const isbn10 = Array.isArray(doc.isbn) ? doc.isbn.find((value: string) => value.length === 10) ?? null : null;
    const coverUrl = doc.cover_i
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-L.jpg`
      : isbn13 || isbn10
        ? `https://covers.openlibrary.org/b/isbn/${isbn13 || isbn10}-L.jpg?default=false`
        : null;
    return {
      externalId: String(doc.key ?? doc.edition_key?.[0] ?? `${doc.title}-${doc.first_publish_year ?? ''}`),
      source: 'open_library', title: doc.title ?? 'Untitled', subtitle: null,
      authors: Array.isArray(doc.author_name) && doc.author_name.length ? doc.author_name : ['Unknown Author'],
      description: '', isbn13, isbn10, pageCount: null, publishedDate: doc.first_publish_year ? String(doc.first_publish_year) : null,
      publisher: Array.isArray(doc.publisher) ? doc.publisher[0] ?? null : null,
      categories: Array.isArray(doc.subject) ? doc.subject.slice(0, 10) : [], averageRating: null, coverUrl,
    };
  }

  async addWantToRead(
    userId: string,
    dto: { title: string; author: string; genre?: string },
  ) {
    return this.addBookToUser(userId, {
      title: dto.title.trim(),
      author: dto.author.trim(),
      genre: dto.genre?.trim() || undefined,
      status: ReadingStatus.WANT_TO_READ,
    });
  }

  private normalizeGenres(value?: string[]) {
    const seen = new Set<string>();
    return (value ?? []).reduce<string[]>((genres, genre) => {
      const trimmed = genre.trim();
      const key = trimmed.toLowerCase();
      if (trimmed && !seen.has(key)) {
        seen.add(key);
        genres.push(trimmed);
      }
      return genres;
    }, []);
  }

  async getRecommendationPreferences(userId: string) {
    const settings = await this.prisma.userSettings.findUnique({ where: { userId } });
    return {
      preferredGenres: settings?.preferredGenres ?? [],
      prioritizeUnread: settings?.prioritizeUnread ?? true,
    };
  }

  async updateRecommendationPreferences(
    userId: string,
    input: { preferredGenres: string[]; prioritizeUnread?: boolean },
  ) {
    const existing = await this.prisma.userSettings.findUnique({ where: { userId } });
    const preferredGenres = this.normalizeGenres(input.preferredGenres);
    const prioritizeUnread = input.prioritizeUnread ?? existing?.prioritizeUnread ?? true;
    const settings = await this.prisma.userSettings.upsert({
      where: { userId },
      create: { userId, preferredGenres, prioritizeUnread },
      update: { preferredGenres, prioritizeUnread },
    });
    return {
      message: 'Recommendation preferences updated',
      preferredGenres: settings.preferredGenres,
      prioritizeUnread: settings.prioritizeUnread,
    };
  }

  @InvalidatesUsers((userId: string) => [userId])
  async addBookToUser(
    userId: string,
    dto: {
      bookId?: string;
      title?: string;
      author?: string;
      isbn?: string;
      coverImage?: string;
      genre?: string;
      pageCount?: number;
      status?: ReadingStatus;
      finishedAt?: string; // "date read" for books read before joining
      rating?: number;
      review?: string;
    },
  ) {
    const DAY_MS = 24 * 60 * 60 * 1000;

    const preference = dto.status
      ? null
      : await this.prisma.userSettings.findUnique({
          where: { userId },
          select: { defaultStatus: true },
        });
    const status = dto.status || preference?.defaultStatus || ReadingStatus.WANT_TO_READ;
    if (!Object.values(ReadingStatus).includes(status)) {
      throw new BadRequestException('Invalid reading status.');
    }

    const rating = dto.rating ?? undefined;
    if (rating !== undefined && !isValidRating(rating)) {
      throw new BadRequestException(RATING_ERROR);
    }

    const reviewText = dto.review?.trim() || undefined;
    if (reviewText && reviewText.length > 500) {
      throw new BadRequestException('Review must be 500 characters or fewer.');
    }

    const pageCount = dto.pageCount ?? undefined;
    if (
      pageCount !== undefined &&
      (!Number.isInteger(pageCount) || pageCount < 1 || pageCount > 10000)
    ) {
      throw new BadRequestException(
        'Page count must be a whole number between 1 and 10000.',
      );
    }

    // Noon UTC keeps the chosen calendar day stable across time zones
    let explicitFinishedAt: Date | undefined;
    if (dto.finishedAt) {
      const raw = /^\d{4}-\d{2}-\d{2}$/.test(dto.finishedAt)
        ? `${dto.finishedAt}T12:00:00.000Z`
        : dto.finishedAt;
      explicitFinishedAt = new Date(raw);
      if (
        Number.isNaN(explicitFinishedAt.getTime()) ||
        explicitFinishedAt.getUTCFullYear() < 1900
      ) {
        throw new BadRequestException('Invalid date read.');
      }
      // 1.5 days of slack so a user's local "today" is never rejected because
      // of the time-zone difference with the server.
      if (explicitFinishedAt.getTime() > Date.now() + 1.5 * DAY_MS) {
        throw new BadRequestException("Date read can't be in the future.");
      }
    }

    let book: Book | null = null;
    let isNewBook = false;

    if (dto.bookId) {
      book = await this.prisma.book.findUnique({ where: { id: dto.bookId } });
      if (!book) {
        throw new NotFoundException('Book not found');
      }
    } else {
      const title = dto.title?.trim();
      const author = dto.author?.trim();
      if (!title || !author) {
        throw new BadRequestException('Title and author are required.');
      }
      const isbn = dto.isbn?.trim() || undefined;

      if (isbn) {
        book = await this.prisma.book.findFirst({ where: { isbn } });
      }
      // Avoid duplicate records for the same book added without an ISBN
      if (!book) {
        book = await this.prisma.book.findFirst({
          where: {
            title: { equals: title, mode: 'insensitive' },
            author: { equals: author, mode: 'insensitive' },
          },
        });
      }
      if (!book) {
        book = await this.prisma.book.create({
          data: {
            title,
            author,
            isbn,
            coverImage: dto.coverImage || undefined,
            genre: dto.genre || undefined,
            pageCount,
          },
        });
        isNewBook = true;
      }
    }

    // Fill in details the shared book record is still missing
    const missing: { coverImage?: string; pageCount?: number } = {};
    if (!book.coverImage && dto.coverImage) missing.coverImage = dto.coverImage;
    if (!book.pageCount && pageCount) missing.pageCount = pageCount;
    if (Object.keys(missing).length > 0) {
      book = await this.prisma.book.update({
        where: { id: book.id },
        data: missing,
      });
    }

    const previous = await this.prisma.userBook.findUnique({
      where: { userId_bookId: { userId, bookId: book.id } },
    });

    const now = new Date();
    const isFinished = status === ReadingStatus.READ;
    const isReading = status === ReadingStatus.READING;
    // Keep the existing "date read" when a finished book is simply re-added
    const finishedAt = isFinished
      ? (explicitFinishedAt ??
        (previous?.status === ReadingStatus.READ && previous.finishedAt
          ? previous.finishedAt
          : now))
      : null;
    const totalPages = book.pageCount ?? null;
    const statusChanged = !previous || previous.status !== status;

    // Finished books count as fully read. Re-starting a finished book resets
    // progress so it doesn't appear 100% done in "Continue reading".
    // A finished book only gets a page count when the book has one stored
    const progress = isFinished
      ? { ...(totalPages ? { pagesRead: totalPages } : {}), percentage: 100 }
      : isReading && previous?.status === ReadingStatus.READ
        ? { pagesRead: 0, percentage: 0 }
        : {};

    const userBook = await this.prisma.userBook.upsert({
      where: {
        userId_bookId: {
          userId,
          bookId: book.id,
        },
      },
      update: {
        status,
        ...progress,
        finishedAt,
        ...(isReading && !previous?.startedAt ? { startedAt: now } : {}),
      },
      create: {
        userId,
        bookId: book.id,
        status,
        ...progress,
        finishedAt,
        startedAt: isReading ? now : isFinished ? finishedAt : null,
      },
      include: {
        book: true,
      },
    });

    if (reviewText || rating !== undefined) {
      await this.prisma.review.upsert({
        where: { userId_bookId: { userId, bookId: book.id } },
        update: {
          ...(rating !== undefined ? { rating } : {}),
          ...(reviewText !== undefined ? { content: reviewText } : {}),
        },
        create: {
          userId,
          bookId: book.id,
          rating: rating ?? null,
          content: reviewText ?? '',
        },
      });
    }

    // Side effects below never change the saved shelf entry, so the reader's
    // request does not wait for Redis, the activity feed, or notifications.
    if (isNewBook) {
      this.jobsQueue
        .add(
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
        )
        .catch((error: unknown) =>
          console.error('Failed to queue book-created job:', error),
        );
    }

    // Log activity dynamically based on status (e.g., Want to Read vs Finished Reading)
    const actionText =
      status === ReadingStatus.READ
        ? 'finished reading'
        : status === ReadingStatus.READING
          ? 'started reading'
          : 'added to want to read';

    // Backdated imports (read before joining) are recorded for the reader's
    // own activity, but as a separate type that is kept out of friends' feeds,
    // and they don't send a notification, as if they just happened today.
    const isBackdated =
      isFinished &&
      explicitFinishedAt !== undefined &&
      now.getTime() - explicitFinishedAt.getTime() > 2 * DAY_MS;

    if (statusChanged) {
      this.activityFeedService
        .logActivity(
          userId,
          isBackdated ? 'LOGGED_BOOK_PAST' : 'LOGGED_BOOK',
          {
            title: book.title,
            author: book.author,
            actionText: isBackdated ? 'added as read' : actionText,
            rating,
            review: reviewText,
            ...(isBackdated ? { readOn: explicitFinishedAt?.toISOString() } : {}),
          },
        )
        .catch((error: unknown) =>
          console.error('Failed to log book activity:', error),
        );
      if (!isBackdated) {
        // notify() never throws; it is fire-and-forget like the activity log
        void this.notifications.bookStatus(userId, status, book.title);
      }
    }

    return userBook;
  }

  async getUserBooks(userId: string, filters: { status?: ReadingStatus; favorite?: boolean }) {
    return this.prisma.userBook.findMany({ where: { userId, ...(filters.status ? { status: filters.status } : {}), ...(filters.favorite !== undefined ? { isFavorite: filters.favorite } : {}) }, include: { book: true }, orderBy: { updatedAt: 'desc' } });
  }

  @InvalidatesUsers((userId: string) => [userId])
  async setFavorite(userId: string, bookId: string, value: boolean) {
    const book = await this.prisma.book.findUnique({ where: { id: bookId }, select: { id: true } });
    if (!book) throw new NotFoundException('Book not found');
    return this.prisma.userBook.upsert({ where: { userId_bookId: { userId, bookId } }, update: { isFavorite: value }, create: { userId, bookId, isFavorite: value }, include: { book: true } });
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
      coverImage: item.book.coverImage,
      // Needed by the Want to Read page to add the book to the library
      isbn: item.book.isbn ?? undefined,
      genre: item.book.genre ?? undefined,
      pageCount: item.book.pageCount ?? undefined,
      coverGradient: 'from-[#C85A2B] to-[#1A1817]',
    }));

    return {
      totalCount,
      books,
    };
  }

  @InvalidatesUsers((userId: string) => [userId])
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

    // Deleting an entry also removes this user's rating/review for the book,
    // so the book's average rating no longer includes it.
    const [deleted] = await this.prisma.$transaction([
      this.prisma.userBook.delete({ where: { id: userBook.id } }),
      this.prisma.review.deleteMany({ where: { userId, bookId } }),
    ]);
    return deleted;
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
      // Most recently *read* first (users can backdate books they read earlier)
      orderBy: [
        { finishedAt: { sort: 'desc', nulls: 'last' } },
        { updatedAt: 'desc' },
      ],
      take: limit,
    });

    const reviews = await this.prisma.review.findMany({
      where: { userId, bookId: { in: userBooks.map((ub) => ub.bookId) } },
      select: { bookId: true, rating: true },
    });
    const ratingByBook = new Map(reviews.map((r) => [r.bookId, r.rating]));

    return userBooks.map((ub) => ({
      id: ub.id,
      title: ub.book?.title || 'Untitled',
      author: ub.book?.author || 'Unknown Author',
      coverUrl: ub.book?.coverImage,
      rating: ratingByBook.get(ub.bookId) ?? 0,
      dateLabel: new Date(ub.finishedAt ?? ub.updatedAt).toLocaleDateString(
        'en-US',
        { month: 'short', day: 'numeric' },
      ),
      coverGradient: 'from-[#8B4513] to-[#5C2E0B]',
    }));
  }

  // Lightweight type-ahead used by the search bars. Unlike advancedSearch it
  // does not write to the search log, so it doesn't skew "trending".
  async getBookSuggestions(userId: string, query: string, limit = 8) {
    const q = query?.trim();
    if (!q || q.length < 2) return [];

    const [local, external] = await Promise.all([
      this.prisma.book.findMany({
        where: {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            { author: { contains: q, mode: 'insensitive' } },
            { isbn: { contains: q, mode: 'insensitive' } },
          ],
        },
        take: 5,
        orderBy: { title: 'asc' },
      }),
      this.searchExternalBooks(q, 5),
    ]);

    // Which of the matching library books are already on this user's shelves
    const shelved = await this.prisma.userBook.findMany({
      where: { userId, bookId: { in: local.map((b) => b.id) } },
      select: { bookId: true, status: true },
    });
    const statusByBook = new Map(shelved.map((s) => [s.bookId, s.status]));

    const norm = (s?: string | null) => (s ?? '').trim().toLowerCase();
    const seen = new Set<string>();
    const markSeen = (
      isbn?: string | null,
      title?: string,
      author?: string,
    ) => {
      if (isbn) seen.add(`isbn:${norm(isbn)}`);
      seen.add(`ta:${norm(title)}|${norm(author)}`);
    };
    const isSeen = (isbn?: string | null, title?: string, author?: string) =>
      (isbn && seen.has(`isbn:${norm(isbn)}`)) ||
      seen.has(`ta:${norm(title)}|${norm(author)}`);

    const results: Array<{
      key: string;
      id?: string;
      title: string;
      author: string;
      coverImage: string | null;
      isbn?: string;
      genre?: string;
      pageCount?: number;
      userStatus?: ReadingStatus;
      source: 'library' | 'external';
    }> = [];

    for (const book of local) {
      markSeen(book.isbn, book.title, book.author);
      results.push({
        key: `local-${book.id}`,
        id: book.id,
        title: book.title,
        author: book.author,
        coverImage: book.coverImage,
        isbn: book.isbn ?? undefined,
        genre: book.genre ?? undefined,
        pageCount: book.pageCount ?? undefined,
        userStatus: statusByBook.get(book.id),
        source: 'library',
      });
    }

    for (const item of external.items) {
      const isbn = item.isbn13 ?? item.isbn10;
      const author = item.authors[0] ?? 'Unknown Author';
      if (isSeen(isbn, item.title, author)) continue;
      markSeen(isbn, item.title, author);
      results.push({
        key: `ext-${item.externalId}`,
        title: item.title,
        author,
        coverImage: item.coverUrl,
        isbn: isbn || undefined,
        genre: item.categories[0] || undefined,
        pageCount: item.pageCount || undefined,
        source: 'external',
      });
    }

    return results.slice(0, limit);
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
    userId?: string; // adds the reader's shelf status to each result
  }) {
    const {
      userId,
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
      if (!Number.isNaN(parsedDate.getTime())) {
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

    // Which of these books are already on the reader's shelves
    const shelved =
      userId && books.length > 0
        ? await this.prisma.userBook.findMany({
            where: { userId, bookId: { in: books.map((b) => b.id) } },
            select: { bookId: true, status: true },
          })
        : [];
    const statusByBook = new Map(shelved.map((s) => [s.bookId, s.status]));

    const bookIds = books.map((b) => b.id);
    const [ratingStats, reviewRows] =
      bookIds.length > 0
        ? await Promise.all([
            this.prisma.review.groupBy({
              by: ['bookId'],
              where: { bookId: { in: bookIds }, rating: { not: null } },
              _avg: { rating: true },
              _count: { rating: true },
            }),
            this.prisma.review.findMany({
              where: { bookId: { in: bookIds }, content: { not: null } },
              orderBy: { updatedAt: 'desc' },
              take: bookIds.length * 5,
              include: {
                user: { select: { name: true, username: true } },
              },
            }),
          ])
        : [[], []];

    const statsByBook = new Map(
      ratingStats.map((s) => [
        s.bookId,
        {
          avgRating:
            s._avg.rating === null ? null : Math.round(s._avg.rating * 10) / 10,
          ratingCount: s._count.rating,
        },
      ]),
    );

    // Up to two written reviews per book, newest first
    const reviewsByBook = new Map<string, typeof reviewRows>();
    for (const review of reviewRows) {
      if (!review.content?.trim()) continue;
      const list = reviewsByBook.get(review.bookId) ?? [];
      if (list.length < 2) {
        list.push(review);
        reviewsByBook.set(review.bookId, list);
      }
    }

    return {
      data: books.map((book) => ({
        ...book,
        userStatus: statusByBook.get(book.id),
        avgRating: statsByBook.get(book.id)?.avgRating ?? null,
        ratingCount: statsByBook.get(book.id)?.ratingCount ?? 0,
        reviews: (reviewsByBook.get(book.id) ?? []).map((r) => ({
          id: r.id,
          rating: r.rating,
          content: r.content,
          updatedAt: r.updatedAt,
          user: r.user,
        })),
      })),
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
        // Don't let a slow external API hang the search dropdown
        signal: AbortSignal.timeout(4000),
      });

      if (!response.ok) {
        console.error(`PRH API returned status ${response.status}`);
        return [];
      }

      const data = await response.json();
      const titles = data?.data?.titles || [];

      // Same mapping the bulk importer uses (src/prisma/import-prh.ts)
      return titles.flatMap((item: any) => {
        const book = mapPrhTitle(item);
        if (!book) return [];
        return [
          {
            id: book.isbn,
            title: book.title,
            author: book.author,
            publisher:
              item.imprint?.description ||
              (typeof item.imprint === 'string' ? item.imprint : '') ||
              'Penguin Random House',
            publishedDate: book.releaseDate?.toISOString().slice(0, 10) ?? '',
            description: item.blurb || '',
            coverImage: book.coverImage,
            isbn: book.isbn,
            genre: book.genre,
            pageCount: book.pageCount,
          },
        ];
      });
    } catch (error) {
      console.error('PRH API internal error:', error);
      return [];
    }
  }

  // Cached per user for 5 minutes. Shelf changes invalidate it. A failure is
  // not cached: the fetcher throws, so the next request recomputes.
  async getRecommendedBooks(userId: string, limit = 10) {
    const take = Number.isInteger(limit) && limit > 0 ? Math.min(limit, 50) : 10;
    try {
      return await this.cache.getOrSet(
        `recommended:${take}`,
        300,
        () => this.getRecommendedBooksUnsafe(userId, limit),
        userId,
      );
    } catch (error) {
      // Recommendations are an enhancement; an empty catalog or a transient
      // database/provider failure must never take down the page.
      console.error('Recommendations unavailable:', error);
      return [];
    }
  }

  private async getRecommendedBooksUnsafe(userId: string, limit = 10) {
    // The homepage asks for a few; the Recommended page asks for more
    const take =
      Number.isInteger(limit) && limit > 0 ? Math.min(limit, 50) : 10;

    // Everything already on the user's shelves is excluded
    const userBooks = await this.prisma.userBook.findMany({
      where: { userId },
      include: { book: true },
      orderBy: { updatedAt: 'desc' },
    });
    const excludedBookIds = userBooks.map((ub) => ub.bookId);

    // Taste profile: finished books weigh more than in-progress ones
    const tasteBooks = userBooks.filter(
      (ub) => ub.status === 'READ' || ub.status === 'READING',
    );
    const authors = new Map<string, number>();
    const genres = new Map<string, number>();
    for (const ub of tasteBooks) {
      const weight = ub.status === 'READ' ? 2 : 1;
      const author = ub.book.author?.trim().toLowerCase();
      const genre = ub.book.genre?.trim().toLowerCase();
      if (author) authors.set(author, (authors.get(author) ?? 0) + weight);
      if (genre) genres.set(genre, (genres.get(genre) ?? 0) + weight);
    }

    // Books by the reader's own authors and genres are fetched directly, so
    // they are not lost in an unordered sample of the catalogue. The sample
    // still runs for everything else, all in one parallel round trip.
    const topAuthors = [...authors.keys()].slice(0, 25);
    const topGenres = [...genres.keys()].slice(0, 25);
    const [recommendationSettings, tasteMatches, sample] = await Promise.all([
      this.prisma.userSettings.findUnique({
        where: { userId },
        select: { preferredGenres: true, prioritizeUnread: true },
      }),
      topAuthors.length + topGenres.length > 0
        ? this.prisma.book.findMany({
            where: {
              id: { notIn: excludedBookIds },
              OR: [
                ...topAuthors.map((author) => ({
                  author: { equals: author, mode: 'insensitive' as const },
                })),
                ...topGenres.map((genre) => ({
                  genre: { equals: genre, mode: 'insensitive' as const },
                })),
              ],
            },
            take: 200,
          })
        : Promise.resolve([]),
      this.prisma.book.findMany({
        where: { id: { notIn: excludedBookIds } },
        take: 200,
      }),
    ]);
    const seenIds = new Set<string>();
    const candidates = [...tasteMatches, ...sample].filter((book) => {
      if (seenIds.has(book.id)) return false;
      seenIds.add(book.id);
      return true;
    });
    const preferredGenres = (recommendationSettings?.preferredGenres ?? []).map((genre) => genre.toLowerCase());

    const scored = candidates
      .map((book) => {
        const author = book.author?.trim().toLowerCase();
        const genre = book.genre?.trim().toLowerCase();
        const preferredGenreMatch = genre && preferredGenres.some((preferred) =>
          genre === preferred || genre.includes(preferred) || preferred.includes(genre),
        );
        const score =
          (preferredGenreMatch ? 1000 : 0) +
          (author ? (authors.get(author) ?? 0) * 3 : 0) +
          (genre ? (genres.get(genre) ?? 0) * 2 : 0);
        return { book, score };
      })
      .sort((a, b) => b.score - a.score);

    // Same author/genre first, then top up with other unread books. Each book
    // says whether it matched the reader's taste, so the page never calls a
    // starter list "based on your authors and genres".
    const matches = scored.filter((s) => s.score > 0);
    const rest = scored.filter((s) => s.score === 0);
    return [...matches, ...rest]
      .slice(0, take)
      .map(({ book, score }) => ({ ...book, matchesTaste: score > 0 }));
  }
}
