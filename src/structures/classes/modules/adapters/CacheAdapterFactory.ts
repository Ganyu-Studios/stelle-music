import type { UsingClient } from "seyfert";
import type {
    BoundCacheAdapterFactory,
    CacheAdapter,
    CacheAdapterFactory,
    CacheAdapterOptions,
} from "#stelle/classes/modules/adapters/CacheAdapter.js";
import { MemoryCacheAdapter } from "#stelle/classes/modules/adapters/MemoryCacheAdapter.js";
import { RedisCacheAdapter } from "#stelle/classes/modules/adapters/RedisCacheAdapter.js";
import { InvalidConfiguration } from "#stelle/utils/errors.js";

/**
 * The name of a built-in cache backend.
 */
export type BuiltinCacheAdapterName = "memory" | "redis";

/**
 * The built-in cache backends, selectable by name in the config's `cache.adapter`.
 * @type {Record<BuiltinCacheAdapterName, CacheAdapterFactory>}
 */
export const BuiltinCacheAdapters: Record<BuiltinCacheAdapterName, CacheAdapterFactory> = {
    memory: <T>(options: CacheAdapterOptions): CacheAdapter<T> => new MemoryCacheAdapter<T>(options),
    redis: <T>(options: CacheAdapterOptions, client: UsingClient): CacheAdapter<T> => new RedisCacheAdapter<T>(client.redis, options),
};

/**
 * Resolve the configured cache backend: a built-in one by name, or the custom factory set as `cache.adapter`.
 * @param {UsingClient} client Stelle's client, including the Redis connection.
 * @returns {BoundCacheAdapterFactory} The configured adapter factory, bound to the client.
 * @throws {InvalidConfiguration} When the configured adapter is neither a built-in name nor a factory.
 */
export function createCacheAdapterFactory(client: UsingClient): BoundCacheAdapterFactory {
    const { adapter } = client.config.cache;

    if (typeof adapter !== "function" && !Object.hasOwn(BuiltinCacheAdapters, adapter)) {
        throw new InvalidConfiguration(
            `Unknown cache adapter "${adapter}". Expected one of: ${Object.keys(BuiltinCacheAdapters).join(", ")}, or a factory function.`,
        );
    }

    const factory: CacheAdapterFactory = typeof adapter === "function" ? adapter : BuiltinCacheAdapters[adapter];

    return <T>(options: CacheAdapterOptions): CacheAdapter<T> => factory<T>(options, client);
}
