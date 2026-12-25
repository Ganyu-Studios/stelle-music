import { join } from "node:path";
import type { StelleConfiguration } from "#stelle/types/index.js";
import { Configuration } from "#stelle/utils/data/configuration.js";
import { InvalidConfiguration } from "#stelle/utils/errors.js";
import { UtilsOps } from "#stelle/utils/functions/internal/utils.js";

/**
 * The flag to check if the configuration is loaded.
 * @type {boolean}
 */
let isLoaded: boolean = false;

/**
 *
 * Read the configuration file: `local.config` if it exists, `default.config` otherwise.
 * @returns {Promise<StelleConfiguration>} The configuration the file exports.
 * @throws {InvalidConfiguration} When none of the files exist.
 */
async function readConfig(): Promise<StelleConfiguration> {
    // *cries in cocogoat*
    const { BaseClient } = await import("seyfert/lib/client/base.js");

    const directory: string = await BaseClient.prototype.getRC().then((i): string => i.locations.config);
    const filenames: string[] = ["local.config", "default.config"];
    const extensions: string[] = [".ts", ".js"];

    for (const filename of filenames) {
        for (const ext of extensions) {
            const file: string = join(directory, `${filename}${ext}`);

            const i: StelleConfiguration | null = await UtilsOps.dynamicImport<StelleConfiguration>(file).catch((error: unknown) => {
                // A missing file is skipped. Check the code, not the stack: Bun doesn't put the code in the stack.
                if ((error as { code?: string } | null)?.code === "ERR_MODULE_NOT_FOUND") return null;
                throw error;
            });

            if (!i || (typeof i === "object" && !Object.keys(i).length)) continue;

            return i;
        }
    }

    throw new InvalidConfiguration(`No config file found in '/config/' with any of the filenames: \n- ${filenames.join("\n- ")}`);
}

/**
 *
 * Load the configuration into `Configuration`. Does nothing if it's already loaded.
 * @returns {Promise<void>} A promise that resolves when the configuration is loaded.
 */
export async function loadConfig(): Promise<void> {
    if (isLoaded) return;

    await reloadConfig();
}

/**
 *
 * Read the configuration file again and update `Configuration` in place, so everything that holds a reference to it
 * (e.g. `client.config`) sees the new values. If the file can't be read, the current values are kept.
 * @returns {Promise<void>} A promise that resolves when the configuration is reloaded.
 */
export async function reloadConfig(): Promise<void> {
    Object.assign(Configuration, await readConfig());
    isLoaded = true;
}
