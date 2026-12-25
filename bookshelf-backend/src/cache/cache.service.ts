import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

const ROOT = 'bookshelf:cache';

@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger('Cache');
  private client: Redis | null;
  private lastWarning = 0;

  constructor() {
    const url = process.env.REDIS_URL || 'redis://localhost:6379';
    this.client = new Redis(url, {
      lazyConnect: true,
      maxRetriesPerRequest: 1,
      commandTimeout: 500,
      connectTimeout: 1000,
      retryStrategy: (times) => Math.min(times * 1000, 10_000),
    });
    this.client.on('error', (error: Error) => this.warn('connection', error));
  }

  static disabled(): CacheService {
    const cache = new CacheService();
    cache.client = null;
    return cache;
  }

  async getOrSet<T>(
    key: string,
    ttlSeconds: number,
    fetcher: () => Promise<T>,
    scope?: string,
  ): Promise<T> {
    if (!this.client) return fetcher();

    let fullKey: string;
    try {
      const version = scope ? await this.userVersion(scope) : 'global';
      fullKey = scope
        ? `${ROOT}:user:${scope}:v${version}:${key}`
        : `${ROOT}:global:${key}`;
      const cached = await this.client.get(fullKey);
      if (cached !== null) return JSON.parse(cached) as T;
    } catch (error) {
      this.warn('read', error);
      return fetcher();
    }

    const value = await fetcher();
    try {
      await this.client.set(fullKey, JSON.stringify(value), 'EX', ttlSeconds);
    } catch (error) {
      this.warn('write', error);
    }
    return value;
  }

  async invalidateUsers(userIds: Array<string | null | undefined>) {
    if (!this.client) return;
    const ids = [...new Set(userIds.filter((id): id is string => Boolean(id)))];
    await Promise.all(
      ids.map((id) =>
        this.client!.incr(this.versionKey(id)).catch((error: unknown) =>
          this.warn('invalidate', error),
        ),
      ),
    );
  }

  async onModuleDestroy() {
    if (this.client) await this.client.quit().catch(() => undefined);
  }

  private versionKey(userId: string) {
    return `${ROOT}:version:user:${userId}`;
  }

  private async userVersion(userId: string): Promise<string> {
    return (await this.client!.get(this.versionKey(userId))) ?? '0';
  }

  private warn(stage: string, error: unknown) {
    const now = Date.now();
    if (now - this.lastWarning < 30_000) return;
    this.lastWarning = now;
    const message = error instanceof Error ? error.message : String(error);
    this.logger.warn(`Redis ${stage} failed; serving uncached: ${message}`);
  }
}
