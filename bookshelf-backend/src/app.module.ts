import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { BullModule } from '@nestjs/bullmq';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { BooksModule } from './books/books.module';
import { SearchModule } from './search/search.module';
import { ReviewsModule } from './reviews/reviews.module';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { FriendsModule } from './friends/friends.module';
import { ActivityFeedModule } from './activity-feed/activity-feed.module';
import { NotificationsModule } from './notifications/notifications.module';
import { AppService } from './app.service';
import { AppController } from './app.controller';
import { JwtStrategy } from './auth/jwt.strategy';
import { CacheModule } from './cache/cache.module';
import { PerfInterceptor } from './common/perf.interceptor';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    CacheModule,
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const rawUrl =
          config.get<string>('REDIS_URL') || 'redis://localhost:6379';
        const redisUrl = new URL(rawUrl);
        const isTls = redisUrl.protocol === 'rediss:';

        return {
          connection: {
            host: redisUrl.hostname,
            port: Number(redisUrl.port) || 6379,
            username: redisUrl.username || undefined,
            password: redisUrl.password || undefined,
            maxRetriesPerRequest: null,
            ...(isTls ? { tls: {} } : {}),
          },
        };
      },
    }),
    AuthModule,
    BooksModule,
    SearchModule,
    ReviewsModule,
    PrismaModule,
    UsersModule,
    FriendsModule,
    ActivityFeedModule,
    NotificationsModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    JwtStrategy,
    { provide: APP_INTERCEPTOR, useClass: PerfInterceptor },
  ],
})
export class AppModule {}
