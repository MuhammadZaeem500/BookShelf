import { CacheService } from './cache.service';
import { InvalidatesUsers } from './invalidates-users.decorator';

// An in-memory stand-in for the Redis commands the cache uses
const fakeRedis = () => {
  const store = new Map<string, string>();
  return {
    store,
    get: jest.fn(async (key: string) => store.get(key) ?? null),
    set: jest.fn(async (key: string, value: string) => {
      store.set(key, value);
      return 'OK';
    }),
    incr: jest.fn(async (key: string) => {
      const next = Number(store.get(key) ?? 0) + 1;
      store.set(key, String(next));
      return next;
    }),
    quit: jest.fn(async () => 'OK'),
  };
};

const withRedis = () => {
  const cache = CacheService.disabled();
  const redis = fakeRedis();
  (cache as any).client = redis;
  return { cache, redis };
};

describe('CacheService', () => {
  it('runs the fetcher every time when disabled', async () => {
    const cache = CacheService.disabled();
    const fetcher = jest.fn().mockResolvedValue({ n: 1 });

    await cache.getOrSet('k', 60, fetcher);
    await cache.getOrSet('k', 60, fetcher);

    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  it('stores a miss with a TTL, and serves the next read from Redis', async () => {
    const { cache, redis } = withRedis();
    const fetcher = jest.fn().mockResolvedValue({ books: 3 });

    expect(await cache.getOrSet('stats', 120, fetcher, 'u1')).toEqual({ books: 3 });
    expect(await cache.getOrSet('stats', 120, fetcher, 'u1')).toEqual({ books: 3 });

    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(redis.set).toHaveBeenCalledWith(
      expect.stringContaining('user:u1:v0:stats'),
      JSON.stringify({ books: 3 }),
      'EX',
      120,
    );
  });

  it('keeps different users apart', async () => {
    const { cache } = withRedis();
    const fetcher = jest.fn().mockResolvedValueOnce('a').mockResolvedValueOnce('b');

    expect(await cache.getOrSet('feed', 60, fetcher, 'u1')).toBe('a');
    expect(await cache.getOrSet('feed', 60, fetcher, 'u2')).toBe('b');
  });

  it('drops a user\'s cached data after invalidation, and leaves others alone', async () => {
    const { cache } = withRedis();
    const fetcher = jest.fn().mockResolvedValue('value');

    await cache.getOrSet('feed', 60, fetcher, 'u1');
    await cache.getOrSet('feed', 60, fetcher, 'u2');
    await cache.invalidateUsers(['u1']);
    await cache.getOrSet('feed', 60, fetcher, 'u1');
    await cache.getOrSet('feed', 60, fetcher, 'u2');

    // u1 was fetched again; u2 was still cached
    expect(fetcher).toHaveBeenCalledTimes(3);
  });

  it('uses a global key for data that is not per user', async () => {
    const { cache, redis } = withRedis();
    await cache.getOrSet('popular:6', 300, async () => [1, 2]);

    expect(redis.set).toHaveBeenCalledWith(
      'bookshelf:cache:global:popular:6',
      '[1,2]',
      'EX',
      300,
    );
  });

  it('does not cache a failed fetch, so the next request tries again', async () => {
    const { cache, redis } = withRedis();
    const fetcher = jest
      .fn()
      .mockRejectedValueOnce(new Error('db down'))
      .mockResolvedValueOnce('ok');

    await expect(cache.getOrSet('k', 60, fetcher, 'u1')).rejects.toThrow('db down');
    expect(redis.set).not.toHaveBeenCalled();
    expect(await cache.getOrSet('k', 60, fetcher, 'u1')).toBe('ok');
  });

  it('falls back to the fetcher when Redis cannot be read', async () => {
    const { cache, redis } = withRedis();
    redis.get.mockRejectedValue(new Error('ECONNREFUSED'));
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fetcher = jest.fn().mockResolvedValue('from-db');

    expect(await cache.getOrSet('k', 60, fetcher, 'u1')).toBe('from-db');
    expect(fetcher).toHaveBeenCalledTimes(1);
  });

  it('still returns the value when Redis cannot be written', async () => {
    const { cache, redis } = withRedis();
    redis.set.mockRejectedValue(new Error('timeout'));
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    expect(await cache.getOrSet('k', 60, async () => 'fresh')).toBe('fresh');
  });

  it('treats corrupted cache entries as a miss', async () => {
    const { cache, redis } = withRedis();
    redis.store.set('bookshelf:cache:global:k', '{not json');

    expect(await cache.getOrSet('k', 60, async () => 'fresh')).toBe('fresh');
  });

  it('invalidation ignores empty and duplicate ids and never throws', async () => {
    const { cache, redis } = withRedis();
    redis.incr.mockRejectedValue(new Error('down'));
    jest.spyOn(console, 'warn').mockImplementation(() => undefined);

    await expect(
      cache.invalidateUsers(['u1', 'u1', null, undefined, '']),
    ).resolves.toBeUndefined();
    expect(redis.incr).toHaveBeenCalledTimes(1);
  });
});

describe('InvalidatesUsers decorator', () => {
  class Service {
    cache: CacheService = CacheService.disabled();

    @InvalidatesUsers((a: string, b: string) => [a, b])
    async follow(a: string, b: string) {
      return 'done';
    }

    @InvalidatesUsers((a: string) => [a])
    async fail(a: string) {
      throw new Error('nope');
    }
  }

  it('invalidates the picked users after the method succeeds', async () => {
    const service = new Service();
    const spy = jest.spyOn(service.cache, 'invalidateUsers').mockResolvedValue();

    expect(await service.follow('me', 'them')).toBe('done');
    expect(spy).toHaveBeenCalledWith(['me', 'them']);
  });

  it('does not invalidate when the method throws', async () => {
    const service = new Service();
    const spy = jest.spyOn(service.cache, 'invalidateUsers').mockResolvedValue();

    await expect(service.fail('me')).rejects.toThrow('nope');
    expect(spy).not.toHaveBeenCalled();
  });
});
