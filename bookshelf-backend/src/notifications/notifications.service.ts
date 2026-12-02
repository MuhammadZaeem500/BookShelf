import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export type NotificationType =
  | 'reading'
  | 'read'
  | 'review'
  | 'follow'
  | 'friend'
  | 'security';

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

  /**
   * Create a notification. Never throws: a notification failure must not
   * break the action (login, logging a book, ...) that triggered it.
   */
  async notify(userId: string, input: NotifyInput) {
    try {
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
