import type { NodeOptions, SearchSources } from "hoshimi";
import type { PermissionStrings, Locale, LocaleString } from "seyfert";
import type { CacheAdapterFactory } from "#stelle/classes/modules/adapters/CacheAdapter.js";
import type { BuiltinCacheAdapterName } from "#stelle/classes/modules/adapters/CacheAdapterFactory.js";

/**
 * The colors configuration interface.
 */
interface Colors {
    /**
     * The primary color of the bot.
     * @default 0x8d86a8
     * @type {number}
     */
    success: number;
    /**
     * The secondary color of the bot.
     * @default 0xece8f1
     * @type {number}
     */
    extra: number;
}

/**
 * The channels configuration interface.
 */
interface Channels {
    /**
     * The channel id where the bot will send the guilds log.
     * @type {string}
     */
    guildsId: string;
    /**
     * The channel id where the bot will send the errors log.
     * @type {string}
     */
    errorsId: string;
}

/**
 * The permissions configuration interface.
 */
interface Permissions {
    /**
     * The voice channel permissions.
     * @default ["ViewChannel", "Connect", "Speak"]
     */
    voicePermissions: PermissionStrings;
    /**
     * The stage channel permissions.
     * @default ["MuteMembers"]
     */
    stagePermissions: PermissionStrings;
    /**
     * The text channel permissions.
     * @default ["ViewChannel", "SendMessages", "EmbedLinks"]
     */
    textPermissions: PermissionStrings;
}

/**
 * The sessions configuration interface.
 */
interface Sessions {
    /**
     * Enable the node resume session.
     * @type {boolean}
     * @default true
     */
    enabled: boolean;
    /**
     * The node session resume time. (In seconds)
     * @type {number}
     * @default 60
     */
    resumeTime: number;
    /**
     * Force the players to resume.
     * @type {boolean}
     * @default true
     */
    resumePlayers: boolean;
    /**
     * The maximum age a persisted session may have to still be restored on a cold start (in milliseconds; use `ms`).
     * Older sessions are pruned instead of reconnected.
     * @type {number}
     * @default ms("2d")
     */
    maxResumeAge: number;
}

/**
 * The cache interface.
 */
interface Cache {
    /**
     * The cache backend: a built-in one by name, or a {@link CacheAdapterFactory} for a custom backend.
     *
     * The adapters are created once, when the database starts, so changing it takes a restart: a config reload doesn't
     * swap the backend of a running bot.
     * @type {BuiltinCacheAdapterName | CacheAdapterFactory}
     * @default "memory"
     * @example
     * adapter: <T>(options, client) => new MyCacheAdapter<T>(options, client),
     */
    adapter: BuiltinCacheAdapterName | CacheAdapterFactory;
    /**
     * The maximum limit of the cache.
     * @type {number}
     * @default 5
     */
    limit: number;
    /**
     * The cache expiration time in milliseconds.
     * @type {number}
     * @default ms("5mins")
     */
    expire: number;
}

/**
 * The rendered-image (banner) disk cache configuration.
 */
interface Images {
    /**
     * Whether to cache rendered now-playing banners on disk.
     * @type {boolean}
     * @default true
     */
    enabled: boolean;
    /**
     * How long a cached banner stays valid, refreshed on each hit. (In milliseconds)
     * @type {number}
     * @default ms("24h")
     */
    ttl: number;
    /**
     * The maximum number of cached banners kept on disk (least-recently-used are evicted first).
     * @type {number}
     * @default 100
     */
    maxEntries: number;
}

/**
 * The music quiz configuration.
 */
interface Quiz {
    /**
     * The candidate pools the quiz draws from: each entry is either a URL (playlist or track) or a plain search
     * query. One entry is picked at random per game (so each game has a coherent theme that rotates across games),
     * then resolved, de-duplicated and shuffled. A playlist contributes its own tracks; a single track/query is
     * expanded into a related mix.
     * @type {string[]}
     */
    sources: string[];
    /**
     * How many tracks (rounds) a single game runs for.
     * @type {number}
     * @default 10
     */
    rounds: number;
    /**
     * How long each track plays before the round advances. (In milliseconds)
     * @type {number}
     * @default ms("30s")
     */
    snippet: number;
}

interface Deleter {
    /**
     * Whether to delete the message when the track ends.
     * @type {boolean}
     * @default false
     */
    onTrackEnd: boolean;
    /**
     * Whether to delete the message when the track is skipped.
     * @type {boolean}
     * @default false
     */
    onTrackSkip: boolean;
    /**
     * Whether to delete the message when the player is stopped.
     * @type {boolean}
     * @default false
     */
    onPlayerStop: boolean;
}

interface TwentyFourSeven {
    /**
     * Whether the bot should stay 24/7 in the voice channel.
     * @type {boolean}
     * @default false
     */
    is247: boolean;
    /**
     * Whether to auto-pause the player when twentyforseven is enabled.
     * @type {boolean}
     * @default true
     */
    autoPause: boolean;
    /**
     * Whether to automatically reconnect a 24/7 player when the bot is disconnected from the voice channel.
     * @type {boolean}
     * @default true
     */
    autoReconnect: boolean;
}

interface Playlists {
    /**
     * The maximum amount of playlists each user can create.
     * @type {number}
     * @default 25
     */
    userLimit: number;
    /**
     * The maximum amount of tracks in a playlist.
     * @type {number}
     * @default 100
     */
    trackLimit: number;
}

/**
 * The configuration interface.
 */
export interface InternalStelleConfiguration {
    /**
     * The default locale.
     * @default "en-US"
     * @type {LocaleString}
     */
    defaultLocale: LocaleString | Locale;
    /**
     * The default prefix used to use text commands.
     * @type {string}
     * @default "stelle"
     */
    defaultPrefix: string;
    /**
     * The default presence update interval in milliseconds.
     * @type {number}
     * @default ms("25s")
     */
    presenceInterval: number;
    /**
     * The prefixes used to use text commands.
     * @type {string[]}
     * @default ["st!"]
     */
    prefixes: string[];
    /**
     * The guild ids to push commands to.
     * @type {string[]}
     */
    guildIds: string[];
    /**
     * The developer ids.
     * @type {string[]}
     */
    developerIds: string[];
    /**
     * The lavalink nodes list.
     * @type {NodeOptions[]}
     */
    nodes: NodeOptions[];
    /**
     * The bot invite link.
     * @type {string}
     */
    inviteLink: string;
    /**
     * The bot repository link.
     * @type {string}
     */
    githubLink: string;
    /**
     * The default lyrics lines to show.
     * @type {number}
     * @default 10
     */
    lyricsLines: number;
    /**
     * The default player volume.
     * @type {number}
     * @default 60
     */
    defaultVolume: number;
    /**
     * The default player search engine.
     * @type {SearchSources}
     * @default "spotify"
     */
    defaultSearchSource: SearchSources;
    /**
     * The disconnect time in milliseconds. (Use the time formatter)
     * @type {number}
     * @default ms("30s")
     */
    disconnectTime: number;
    /**
     * The colors configuration.
     * @type {Colors}
     */
    color: Colors;
    /**
     * The channels configuration.
     * @type {Channels}
     */
    channels: Channels;
    /**
     * The permissions configuration.
     * @type {Permissions}
     */
    permissions: Permissions;
    /**
     * The sessions configuration.
     * @type {Sessions}
     */
    sessions: Sessions;
    /**
     * The cache configuration.
     * @type {Cache}
     */
    cache: Cache;
    /**
     * The rendered-image (banner) disk cache configuration.
     * @type {Images}
     */
    images: Images;
    /**
     * The deleter message configuration.
     * @type {Deleter}
     */
    deleter: Deleter;
    /**
     * Whether the bot should stay 24/7 in the voice channel.
     * @type {boolean}
     * @default false
     */
    twentyfourseven: TwentyFourSeven;
    /**
     * The playlists configuration.
     * @type {Playlists}
     */
    playlists: Playlists;
    /**
     * The music quiz configuration.
     * @type {Quiz}
     */
    quiz: Quiz;
}

/**
 * The loadable configuration interface.
 * @interface StelleConfiguration
 * @extends {InternalStelleConfiguration}
 */
// where the magic occurs
export interface StelleConfiguration extends InternalStelleConfiguration {
    /**
     * Loads the configuration.
     * @returns {Promise<void>} A promise that resolves when the configuration is loaded.
     */
    load(): Promise<void>;
    /**
     * Reloads the configuration.
     * @returns {Promise<void>} A promise that resolves when the configuration is reloaded.
     */
    reload(): Promise<void>;
}
