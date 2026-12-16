import { Test, TestingModule } from '@nestjs/testing';
import { CacheService } from '../cache/cache.service';
import { ReviewsService } from './reviews.service';
import { PrismaService } from '../prisma/prisma.service';
import { ActivityFeedService } from '../activity-feed/activity-feed.service';
import { NotificationsService } from '../notifications/notifications.service';

describe('ReviewsService', () => {
  let service: ReviewsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ReviewsService,
        { provide: CacheService, useValue: CacheService.disabled() },
        {
          provide: PrismaService,
          useValue: {
            userBook: { upsert: jest.fn(), findMany: jest.fn() },
            review: {
              create: jest.fn(),
              update: jest.fn(),
              findFirst: jest.fn(),
              findUnique: jest.fn(),
              aggregate: jest.fn(),
            },
            activity: { create: jest.fn() },
          },
        },
        { provide: ActivityFeedService, useValue: { logActivity: jest.fn() } },
        {
          provide: NotificationsService,
          useValue: { bookStatus: jest.fn(), notify: jest.fn() },
        },
      ],
    }).compile();

    service = module.get<ReviewsService>(ReviewsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
});
