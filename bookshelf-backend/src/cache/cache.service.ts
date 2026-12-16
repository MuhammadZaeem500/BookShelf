import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import Redis from 'ioredis';

const ROOT = 'bookshelf:cache';

/**
 * Read-through Redis cache. Every failure (Redis down, slow, bad JSON) falls
 * back to running the fetcher, so a cache outage never fails a request.
 *
 * Per-user data uses a version number: invalidating a user bumps the version,
 * which makes every older key for that user unreachable. That avoids SCAN and
 * DEL over key patterns, and the orphaned keys expire on their own TTL.
 */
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

  /** A cache that never talks to Redis: every call runs the fetcher. */
  static disabled(): CacheService {
    const cache = new CacheService();
    cache.client = null;
    return cache;
  }

  /**
   * Returns the cached value for `key`, or runs `fetcher` and caches its
   * result for `ttlSeconds`. Pass `scope` (a user id) for per-user data so
   * `invalidateUsers` can drop it.
   */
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

    // The version was read before the fetch, so a write that lands during the
    // fetch is stored under the old version and never served again.
    const value = await fetcher();
    try {
      await this.client.set(fullKey, JSON.stringify(value), 'EX', ttlSeconds);
    } catch (error) {
      this.warn('write', error);
    }
    return value;
  }

  /** Drops every cached per-user entry for these users. Never throws. */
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

  // Logs at most once every 30 seconds so an outage does not flood the logs
  private warn(stage: string, error: unknown) {
    const now = Date.now();
    if (now - this.lastWarning < 30_000) return;
    this.lastWarning = now;
    const message = error instanceof Error ? error.message : String(error);
    this.logger.warn(`Redis ${stage} failed; serving uncached: ${message}`);
  }
}
