import { RedisClient } from "bun";
import {
    Client,
    LimitedCollection,
    LimitedMemoryAdapter,
    type LogLevels,
    ActivityType,
    type GatewayPresenceUpdateData,
    PresenceUpdateStatus,
} from "seyfert";
import { StelleDatabase } from "#stelle/classes/database/Database.js";
import { StelleManager } from "#stelle/classes/manager/Manager.js";
import { StelleMiddlewares } from "#stelle/middlewares/index.js";
import type { StelleConfiguration } from "#stelle/types/index.js";
import { Configuration } from "#stelle/utils/data/configuration.js";
import { StelleMeta, StellePaths, StelleRedis, StelleText } from "#stelle/utils/data/constants.js";
import { reloadConfig } from "#stelle/utils/functions/internal/config.js";
import { StelleContext } from "#stelle/utils/functions/internal/context.js";
import { LoggerOps } from "#stelle/utils/functions/internal/logger.js";
import { OverridesOps } from "#stelle/utils/functions/internal/overrides.js";
import { sendErrorReport } from "#stelle/utils/functions/internal/report.js";
import { UtilsOps } from "#stelle/utils/functions/internal/utils.js";
import { type PluginsDefinition, plugins } from "#stelle/utils/plugins.js";

/**
 * Class representing the main client of the bot.
 * @extends Client
 * @class Stelle
 */
export class Stelle extends Client<PluginsDefinition, true> {
    /**
     * The client configuration.
     * @type {StelleConfiguration}
     * @readonly
     */
    readonly config: StelleConfiguration = Configuration;

    /**
     * The client cooldowns collection.
     * @type {LimitedCollection<string, number>}
     * @readonly
     */
    readonly cooldowns: LimitedCollection<string, number> = new LimitedCollection<string, number>();

    /**
     * The Redis client instance. Bun's client stops reconnecting after `maxRetries` (20 by default, ~31 s of backoff)
     * and then stays closed for good; node-redis retried forever, so the limit is raised to outlive any real outage
     * (1M retries at the 2 s backoff cap is ~23 days). It also makes `connect()` wait for Redis at boot.
     * @type {RedisClient}
     * @readonly
     */
    readonly redis: RedisClient = new RedisClient(StelleRedis.GetUrl(), { maxRetries: 1_000_000 });

    /**
     * The client database instance.
     * @type {StelleDatabase}
     */
    readonly database: StelleDatabase;

    /**
     * The client lavalink manager instance.
     * @type {StelleManager}
     */
    readonly manager: StelleManager;

    /**
     * The timestamp when the client is ready.
     * @type {number}
     * @default 0
     * @readonly
     */
    public readyTimestamp: number = 0;

    /**
     * Creates an instance of the Stelle client.
     */
    constructor() {
        super({
            plugins,
            context: StelleContext,
            globalMiddlewares: ["checkCooldown", "checkVerifications"],
            presence: (): GatewayPresenceUpdateData => ({
                afk: false,
                since: Date.now(),
                status: PresenceUpdateStatus.Idle,
                activities: [{ name: "Traveling... 🌠", type: ActivityType.Playing }],
            }),
            allowedMentions: {
                replied_user: false,
                parse: ["roles", "users"],
            },
            components: {
                defaults: {
                    onRunError: (ctx, error) => OverridesOps.runError(ctx, error),
                },
            },
            commands: {
                reply: (): boolean => true,
                prefix: async ({ client, guildId }): Promise<string[]> => {
                    const prefixes: string[] = [...client.config.prefixes, client.config.defaultPrefix];

                    if (guildId) prefixes.push(await client.database.prefixes.get(guildId));

                    return prefixes.map((prefix): string => prefix.toLowerCase());
                },
                deferReplyResponse: ({ client }) => ({
                    content: `<a:typing:1214253750093488149> **${client.me.username}** ${StelleText.Think()}`,
                }),
                defaults: {
                    onBotPermissionsFail: (ctx, permissions) => OverridesOps.botPermissions(ctx, permissions),
                    onOptionsError: (ctx) => OverridesOps.options(ctx),
                    onPermissionsFail: (ctx, permissions) => OverridesOps.permissions(ctx, permissions),
                    onRunError: (ctx, error) => OverridesOps.runError(ctx, error),
                },
            },
        });

        this.database = new StelleDatabase(this);
        this.manager = new StelleManager(this);
    }

    /**
     * Start the main process of the client.
     * @returns {Promise<void>} A promise, yay!
     */
    public async run(): Promise<void> {
        await LoggerOps.watermark();

        this.setServices({
            middlewares: StelleMiddlewares,
            cache: {
                adapter: new LimitedMemoryAdapter({
                    message: this.config.cache,
                }),
                disabledCache: {
                    bans: true,
                    emojis: true,
                    stickers: true,
                    roles: true,
                    overwrites: true,
                    presences: true,
                },
            },
            langs: {
                default: this.config.defaultLocale,
                aliases: {
                    "es-419": ["es-ES"],
                },
            },
        });

        if (this.cache.messages) this.cache.messages.filter = (message): boolean => message.author.id === this.botId;

        this.events.onFail = (_, error): void => {
            void sendErrorReport({ error });
        };

        this.redis.onconnect = (): void => this.logger.info("[Redis] Connected");
        this.redis.onclose = (error): void => this.logger.error(`[Redis] Connection closed | error: ${UtilsOps.inspect(error)}`);

        await this.redis.connect();
        await this.manager.load();
        await this.start();
    }

    /**
     *
     * Reload Stelle.
     * @returns {Promise<void>} A promise, yeah... that's all.
     */
    public async reload(): Promise<void> {
        this.logger.warn("[Client] Reload started");

        const cachePath: string = StellePaths.GetCommandsPath();

        try {
            await this.events.reloadAll();
            await this.commands.reloadAll();
            await this.langs.reloadAll();
            await this.manager.reloadAll();
            await reloadConfig();

            await this.uploadCommands({ cachePath });

            this.logger.info("[Client] Reload completed");
        } catch (error) {
            this.logger.error(`[Client] Reload failed | error: ${UtilsOps.inspect(error)}`);
            throw error;
        }
    }

    /**
     *
     * Shut Stelle down gracefully: close every gateway shard so Discord sees a clean disconnect, then close the database
     * and Redis. Bun's `close()` rejects every command still in flight, so a `PING` is awaited first: Redis answers in
     * order, so it resolves only once the commands sent before it (the last queue writes) have landed. Lavalink is left
     * untouched on purpose: with session resuming enabled, the node keeps the players alive for the resume window and the
     * next start restores them from the (synchronously persisted) sessions.
     * @returns {Promise<void>} A promise that resolves once the gateway, the database and Redis are closed.
     */
    public async shutdown(): Promise<void> {
        this.logger.warn("[Client] Shutdown started");

        // The gateway doesn't exist yet when the process is killed before the bot finishes starting.
        (this.gateway as this["gateway"] | undefined)?.disconnectAll();

        await this.database.disconnect();

        if (this.redis.connected) {
            await this.redis.ping();

            // A deliberate close is not a connection error.
            this.redis.onclose = null;
            this.redis.close();
        }

        this.logger.info("[Client] Shutdown completed");
    }

    /**
     * Logs a message through the debug logger at the given level.
     *
     * This targets {@link debugger} — the opt-in logger Seyfert only creates when the bot runs with `--debug` — not the
     * always-on {@link logger}. It is a no-op outside debug mode: the `StelleMeta.Debug` flag short-circuits before the
     * logger is touched, and the `this.debugger` guard covers the edge case where the flag is set but the logger was
     * never created.
     * @param {LogLevels} level The severity level for the entry.
     * @param {...unknown} args The message(s) to log.
     * @returns {void}
     */
    public debug(level: LogLevels, ...args: unknown[]): void {
        if (!StelleMeta.Debug || !this.debugger) return;

        this.debugger.rawLog(level, ...args);
    }
}
