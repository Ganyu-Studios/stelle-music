import { z } from "zod";
import type { StelleConfiguration } from "#stelle/types/index.js";
import { InvalidEnvironment } from "#stelle/utils/errors.js";

const envSchema = z.object({
    TOKEN: z.string(),
    DATABASE_URL: z.string(),
    ERRORS_WEBHOOK: z.string(),
    REDIS_HOST: z.string(),
    REDIS_PORT: z.coerce.number(),
    REDIS_PASSWORD: z.string(),
    REDIS_USERNAME: z.string().default("default"),
    // Not `z.coerce.boolean()`: it reads the string "false" as true. This parses true/false, 1/0, yes/no and on/off.
    REDIS_SECURE: z.stringbool().default(true),
});

/**
 * The environment variables schema.
 * @type {z.infer<typeof envSchema>}
 */
export type StelleEnvironment = z.infer<typeof envSchema>;

/**
 * The configuration of the bot. It starts empty: `loadConfig` fills it from the config files before the client is created.
 * @type {StelleConfiguration}
 */
export const Configuration: StelleConfiguration = {} as StelleConfiguration;

/**
 * Creates a new configuration object.
 * @param {StelleConfiguration} data The configuration data.
 * @returns {StelleConfiguration} The new configuration object.
 */
export const createConfig = (data: StelleConfiguration): StelleConfiguration => data;

/**
 * The environment variables.
 * @type {StelleEnvironment}
 */
export const Environment: StelleEnvironment = envSchema
    .catch(({ issues }): never => {
        const message: string = issues
            .map(
                (issue): string =>
                    `❌ Stelle [${issue.path?.join(".") ?? "UNKNOWN"}]: Invalid input: expected ${String(issue.expected)}, received ${String(issue.received)}`,
            )
            .join("\n");

        console.info(message);

        throw new InvalidEnvironment("Invalid environment variables.");
    })
    .parse(process.env);
