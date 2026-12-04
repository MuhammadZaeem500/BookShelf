import { Logger, Module } from '@nestjs/common';
import { BullModule, Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { BooksController } from './books.controller';
import { BooksService } from './books.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ActivityFeedModule } from '../activity-feed/activity-feed.module';

@Processor('bookshelf-jobs')
export class BookshelfJobsProcessor extends WorkerHost {
  private readonly logger = new Logger(BookshelfJobsProcessor.name);

  async process(
    job: Job<{ bookId?: string; title?: string; userId?: string }>,
  ): Promise<void> {
    switch (job.name) {
      case 'book-created':
        this.logger.log(
          `Processed book-created job for "${job.data.title}" (id: ${job.data.bookId})`,
        );
        break;
      default:
        this.logger.warn(`Unhandled job name: ${job.name}`);
    }
  }
}

@Module({
  imports: [
    PrismaModule,
    ActivityFeedModule,
    BullModule.registerQueue({ name: 'bookshelf-jobs' }),
  ],
  controllers: [BooksController],
  providers: [BooksService, BookshelfJobsProcessor],
  exports: [BooksService],
})
export class BooksModule {}
