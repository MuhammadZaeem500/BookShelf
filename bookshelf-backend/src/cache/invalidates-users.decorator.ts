import type { CacheService } from './cache.service';

export function InvalidatesUsers<TArgs extends unknown[]>(
  pick: (...args: TArgs) => Array<string | null | undefined>,
) {
  return function (
    _target: object,
    _propertyKey: string,
    descriptor: PropertyDescriptor,
  ) {
    const original = descriptor.value as (...args: unknown[]) => Promise<unknown>;
    descriptor.value = async function (
      this: { cache?: CacheService },
      ...args: unknown[]
    ) {
      const result = await original.apply(this, args);
      await this.cache?.invalidateUsers(pick(...(args as TArgs)));
      return result;
    };
    return descriptor;
  };
}
