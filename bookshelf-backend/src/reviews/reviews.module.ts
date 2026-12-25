import { Module } from '@nestjs/common';
import { ReviewsController } from '../reviews/reviews.controller';
import { ReviewsService } from '../reviews/reviews.service';
import { PrismaModule } from '../prisma/prisma.module';
import { ActivityFeedModule } from '../activity-feed/activity-feed.module';

@Module({
  imports: [
    PrismaModule,
    ActivityFeedModule,
  ],
  controllers: [ReviewsController],
  providers: [ReviewsService],
  exports: [ReviewsService],
})
export class ReviewsModule {}
