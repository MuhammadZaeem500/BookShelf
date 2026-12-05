import {
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type NotificationType =
  'reading' | 'read' | 'review' | 'follow' | 'friend' | 'security';

interface NotifyInput {
  type: NotificationType;
  actorName: string;
  action: string;
  target?: string | null;
  /** Skip if an identical notification was created within this many minutes */
  dedupeMinutes?: number;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  constructor(private readonly prisma: PrismaService) {}

  async listForUser(
    userId: string,
    options: { unread?: boolean; offset?: number; limit?: number } = {},
  ) {
    const requestedLimit = Number.isFinite(options.limit) ? options.limit! : 20;
    const requestedOffset = Number.isFinite(options.offset) ? options.offset! : 0;
    const limit = Math.min(100, Math.max(1, Math.trunc(requestedLimit)));
    const offset = Math.max(0, Math.trunc(requestedOffset));
    const where = {
      userId,
      ...(options.unread === undefined ? {} : { unread: options.unread }),
    };
    const [rows, total, unreadCount] = await Promise.all([
      this.prisma.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: offset,
        take: limit + 1,
      }),
      this.prisma.notification.count({ where }),
      this.prisma.notification.count({ where: { userId, unread: true } }),
    ]);
    const hasMore = rows.length > limit;
    const items = rows.slice(0, limit).map((n) => ({
      id: n.id,
      type: n.type,
      user: n.actorName,
      action: n.action,
      target: n.target || undefined,
      createdAt: n.createdAt.toISOString(),
      time: n.createdAt.toISOString(),
      unread: n.unread,
    }));
    return {
      items,
      nextOffset: hasMore ? offset + limit : null,
      total,
      unreadCount,
    };
  }

  async listAllForUser(userId: string) {
    const result = await this.listForUser(userId, { limit: 100 });
    return result.items;
  }

  async markOneRead(userId: string, notificationId: string) {
    const result = await this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { unread: false },
    });
    if (!result.count) throw new NotFoundException('Notification not found');
    return { success: true };
  }

  async markAllRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, unread: true },
      data: { unread: false },
    });
    return { success: true };
  }

  async deleteForUser(userId: string, notificationId: string) {
    const result = await this.prisma.notification.deleteMany({
      where: { id: notificationId, userId },
    });
    if (!result.count) throw new NotFoundException('Notification not found');
    return { success: true };
  }

  async deleteAllForUser(userId: string) {
    const result = await this.prisma.notification.deleteMany({
      where: { userId },
    });
    return { success: true, deletedCount: result.count };
  }

  /**
   * Create a notification. Never throws: a notification failure must not
   * break the action (login, logging a book, ...) that triggered it.
   */
  async notify(userId: string, input: NotifyInput) {
    try {
      const preferenceKey = this.preferenceKey(input.type);
      if (preferenceKey) {
        const preferences = await this.prisma.notificationPreferences.findUnique({
          where: { userId },
          select: { [preferenceKey]: true },
        });
        // Missing preference rows intentionally use the historical defaults.
        if (
          preferences &&
          (preferences as Record<string, boolean | null>)[preferenceKey] === false
        ) {
          return null;
        }
      }
      const target = input.target ?? null;

      if (input.dedupeMinutes) {
        const since = new Date(Date.now() - input.dedupeMinutes * 60_000);
        const duplicate = await this.prisma.notification.findFirst({
          where: {
            userId,
            type: input.type,
            // Same actor only: two different people following you within the
            // window must both notify.
            actorName: input.actorName,
            action: input.action,
            target,
            createdAt: { gte: since },
          },
        });
        if (duplicate) return null;
      }

      return await this.prisma.notification.create({
        data: {
          userId,
          type: input.type,
          actorName: input.actorName,
          action: input.action,
          target,
          unread: true,
        },
      });
    } catch (err) {
      this.logger.error(
        `Failed to create "${input.type}" notification: ${
          err instanceof Error ? err.message : String(err)
        }`,
      );
      return null;
    }
  }

  private preferenceKey(
    type: NotificationType,
  ): 'newFollowers' | 'friendActivity' | 'bookRecommendations' | 'reviewLikesComments' | null {
    if (type === 'follow') return 'newFollowers';
    if (type === 'friend' || type === 'reading' || type === 'read') {
      return 'friendActivity';
    }
    if (type === 'review') return 'reviewLikesComments';
    return null;
  }

  /** Notification for the user's own book status change (reading/read/shelf) */
  bookStatus(userId: string, status: string, bookTitle: string) {
    if (status === 'READING') {
      return this.notify(userId, {
        type: 'reading',
        actorName: 'You',
        action: 'started reading',
        target: bookTitle,
      });
    }
    if (status === 'READ') {
      return this.notify(userId, {
        type: 'read',
        actorName: 'You',
        action: 'finished reading',
        target: bookTitle,
      });
    }
    return this.notify(userId, {
      type: 'reading',
      actorName: 'You',
      action: 'added to your Want to Read shelf:',
      target: bookTitle,
    });
  }

  /** Security notification, shown as coming from "Security" */
  security(
    userId: string,
    action: string,
    options: { target?: string; dedupeMinutes?: number } = {},
  ) {
    return this.notify(userId, {
      type: 'security',
      actorName: 'Security',
      action,
      target: options.target,
      dedupeMinutes: options.dedupeMinutes,
    });
  }
}
