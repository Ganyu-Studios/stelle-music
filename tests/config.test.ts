/* eslint-disable @typescript-eslint/no-unnecessary-condition -- assert.equal/deepEqual type predicates narrow types that are already known; the runtime assertions are the point. */
import assert from "node:assert/strict";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { after, test } from "node:test";

// `configuration.ts` parses `process.env` at import time (`Environment.parse`), so dummy values are needed.
process.env.TOKEN ||= "test-token";
process.env.DATABASE_URL ||= "mongodb://127.0.0.1:27017/stelle-test";
process.env.ERRORS_WEBHOOK ||= "https://example.com/webhook";
process.env.REDIS_HOST ||= "127.0.0.1";
process.env.REDIS_PORT ||= "6379";
process.env.REDIS_PASSWORD ||= "test";

// Seyfert's modules import each other: its entry point has to load before `base.js`, or the client classes break.
await import("seyfert");
const { BaseClient } = await import("seyfert/lib/client/base.js");
const { Configuration } = await import("#stelle/utils/data/configuration.js");
const { loadConfig, reloadConfig } = await import("#stelle/utils/functions/internal/config.js");
const { UtilsOps } = await import("#stelle/utils/functions/internal/utils.js");

const directory: string = await mkdtemp(join(tmpdir(), "stelle-config-"));

// Point the loader to a temporary config folder instead of the real one.
const getRC = Object.getOwnPropertyDescriptor(BaseClient.prototype, "getRC")!;
Object.defineProperty(BaseClient.prototype, "getRC", {
    ...getRC,
    value: (): Promise<object> => Promise.resolve({ locations: { config: directory } }),
});

after(async (): Promise<void> => {
    Object.defineProperty(BaseClient.prototype, "getRC", getRC);
    await rm(directory, { recursive: true, force: true });
});

/**
 * Write a config file in the temporary folder.
 * @param {string} name The config name.
 * @param {string} lyricsLines The source of the `lyricsLines` value.
 * @returns {Promise<void>} A promise that resolves when the file is written.
 */
async function writeConfig(name: "default" | "local", lyricsLines: string): Promise<void> {
    await writeFile(join(directory, `${name}.config.ts`), `export default { lyricsLines: ${lyricsLines} };\n`);
    // Imports are cache-busted with the current milliseconds, so two reads must not land on the same one.
    await UtilsOps.wait(5);
}

// A single test on purpose: the loader keeps state between calls, so the order of the steps matters.
void test("config: loads once, reloads in place and recovers from a broken file", async (): Promise<void> => {
    await assert.rejects(loadConfig(), { name: "Stelle [InvalidConfiguration]" }, "no config file must be an error");

    await writeConfig("default", "1");
    await loadConfig();
    assert.equal(Configuration.lyricsLines, 1);

    await writeConfig("default", "2");
    await loadConfig();
    assert.equal(Configuration.lyricsLines, 1, "loading twice must not read the file again");

    await reloadConfig();
    assert.equal(Configuration.lyricsLines, 2);

    await writeConfig("default", "=");
    await assert.rejects(reloadConfig());
    assert.equal(Configuration.lyricsLines, 2, "a failed reload must keep the current values");

    await writeConfig("default", "3");
    await reloadConfig();
    assert.equal(Configuration.lyricsLines, 3, "a failed reload must not block the next one");

    await writeConfig("local", "4");
    await reloadConfig();
    assert.equal(Configuration.lyricsLines, 4, "local.config must win over default.config");
});
