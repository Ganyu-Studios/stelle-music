/* eslint-disable @typescript-eslint/no-unnecessary-condition -- assert.equal/deepEqual type predicates narrow types that are already known; the runtime assertions are the point. */
import assert from "node:assert/strict";
import { test } from "node:test";
import type { RedisClient } from "bun";

// Same reason as in `cache.test.ts`: importing anything under `#stelle` pulls in `configuration.ts`, which parses
// `process.env` at import time. Dummy values are enough; no connection is ever opened.
process.env.TOKEN ||= "test-token";
process.env.DATABASE_URL ||= "mongodb://127.0.0.1:27017/stelle-test";
process.env.ERRORS_WEBHOOK ||= "https://example.com/webhook";
process.env.REDIS_HOST ||= "127.0.0.1";
process.env.REDIS_PORT ||= "6379";
process.env.REDIS_PASSWORD ||= "test";

const { RedisQueueStore } = await import("#stelle/classes/manager/Store.js");

/**
 * Stands in for the pieces of Bun's `RedisClient` the store touches. `scan` mirrors the SCAN contract: it pages
 * through the keyspace with a cursor (`"0"` starts and ends an iteration), honours `MATCH` glob patterns, and keeps
 * returning the keys that existed when the iteration started even while earlier pages are being deleted.
 */
function createFakeRedis(seed: Record<string, string>, pageSize: number = 2) {
    const store = new Map<string, string>(Object.entries(seed));
    const calls: string[] = [];
    let snapshot: string[] = [];

    const fake = {
        keys: (): string[] => [...store.keys()],
        calls,
        get(key: string): Promise<string | null> {
            return Promise.resolve(store.get(key) ?? null);
        },
        set(key: string, value: string): Promise<void> {
            store.set(key, value);
            return Promise.resolve();
        },
        del(...keys: string[]): Promise<number> {
            calls.push(`del:${keys.length}`);

            return Promise.resolve(keys.filter((key): boolean => store.delete(key)).length);
        },
        exists(key: string): Promise<boolean> {
            return Promise.resolve(store.has(key));
        },
        flushall(): Promise<void> {
            return Promise.reject(new Error("flushall must not be reachable: it would wipe keys this store does not own."));
        },
        scan(cursor: string, _match: "MATCH", match: string): Promise<[string, string[]]> {
            if (cursor === "0") {
                const pattern = new RegExp(
                    `^${match
                        .split("*")
                        .map((part): string => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
                        .join(".*")}$`,
                );

                snapshot = [...store.keys()].filter((key): boolean => pattern.test(key));
            }

            const start: number = Number(cursor);
            const end: number = start + pageSize;

            return Promise.resolve([end >= snapshot.length ? "0" : String(end), snapshot.slice(start, end)]);
        },
    };

    return fake;
}

void test("clear only removes keys in the store's namespace", async () => {
    const fake = createFakeRedis({
        "stellequeue:111": "{}",
        "stellequeue:222": "{}",
        "stellequeue:333": "{}",
        "internal:444": "{}",
        "session:555": "{}",
        unrelated: "{}",
    });

    const store = new RedisQueueStore(fake as unknown as RedisClient);
    store.namespace = "stellequeue";

    await store.clear();

    assert.deepEqual(fake.keys().toSorted(), ["internal:444", "session:555", "unrelated"]);
});

void test("clear deletes in batches instead of one round-trip per key", async () => {
    const seed: Record<string, string> = {};
    for (let index = 0; index < 5; index++) seed[`stellequeue:${index}`] = "{}";

    const fake = createFakeRedis(seed);

    const store = new RedisQueueStore(fake as unknown as RedisClient);
    store.namespace = "stellequeue";

    await store.clear();

    assert.deepEqual(fake.keys(), []);
    // Three pages of at most two keys each, not five separate deletes.
    assert.deepEqual(fake.calls, ["del:2", "del:2", "del:1"]);
});

void test("clear is a no-op when the namespace holds nothing", async () => {
    const fake = createFakeRedis({ "internal:444": "{}" });

    const store = new RedisQueueStore(fake as unknown as RedisClient);
    store.namespace = "stellequeue";

    await store.clear();

    assert.deepEqual(fake.keys(), ["internal:444"]);
    assert.deepEqual(fake.calls, []);
});
