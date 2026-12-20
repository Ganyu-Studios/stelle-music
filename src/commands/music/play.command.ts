import { LoadType, type QueryResult, type TrackStructure } from "hoshimi";
import {
    type AllGuildVoiceChannels,
    Command,
    createStringOption,
    Declare,
    type DefaultLocale,
    Embed,
    type GuildCommandContext,
    type GuildMember,
    LocalesT,
    type MessageStructure,
    Middlewares,
    Options,
    type VoiceState,
    type WebhookMessageStructure,
    EmbedColors,
    ApplicationIntegrationType,
    InteractionContextType,
    MessageFlags,
} from "seyfert";
import { StelleCategory } from "#stelle/types/index.js";
import { StelleOptions } from "#stelle/utils/decorator.js";
import { ContextOps } from "#stelle/utils/functions/internal/context.js";
import { OverridesOps } from "#stelle/utils/functions/internal/overrides.js";
import { TrackOps } from "#stelle/utils/functions/internal/track.js";
import { AutocompleteNoticeValue, UtilsOps } from "#stelle/utils/functions/internal/utils.js";
import { playQuery } from "#stelle/utils/functions/manager/play.js";

/**
 * The time budget to answer the query autocomplete, in milliseconds. Discord drops an autocomplete that isn't answered
 * within 3 seconds (Unknown interaction, 10062); the margin covers the gateway delivery and the response round trip.
 * @type {number}
 */
const AUTOCOMPLETE_BUDGET: number = 2_500;

/**
 * Discord's maximum length for an autocomplete choice value. A single longer value fails the whole response
 * (Invalid Form Body 50035, APPLICATION_COMMAND_OPTIONS_VALUE_TOO_LARGE).
 * @type {number}
 */
const CHOICE_VALUE_LIMIT: number = 100;

/**
 *
 * The value an autocomplete choice submits for a track: its URL, which plays that exact track, or, when the URL is too
 * long for a choice value (e.g. SoundCloud or Apple Music URLs built from long titles), its title and author, which
 * the command then searches like any typed query.
 * @param {TrackStructure} track The track to pick.
 * @returns {string} The choice value, at most {@link CHOICE_VALUE_LIMIT} characters.
 */
function choiceValue(track: TrackStructure): string {
    const { uri, title, author } = track.info;
    if (uri.length <= CHOICE_VALUE_LIMIT) return uri;

    // Cut by code points, so a surrogate pair (e.g. an emoji in the title) is never split in half.
    let value: string = "";
    for (const char of `${title} ${author}`) {
        if (value.length + char.length > CHOICE_VALUE_LIMIT) break;
        value += char;
    }

    return value.trim();
}

const options = {
    query: createStringOption({
        onAutocompleteError: (interaction, error) => OverridesOps.autocompleteError(interaction, error),
        description: "Enter the track name or url.",
        required: true,
        locales: {
            name: "locales.play.option.name",
            description: "locales.play.option.description",
        },
        autocomplete: async (interaction): Promise<void> => {
            const start: number = Date.now();
            const { client, member, guildId } = interaction;

            const localeString: string = interaction.user.locale ?? client.config.defaultLocale;
            const t: DefaultLocale = client.t(localeString).get();

            if (!(guildId && member)) return interaction.respond(UtilsOps.autocomplete(t.messages.events.autocomplete.no.guild));

            // Independent lookups: run them together to keep the search's share of the time budget.
            const [{ searchPlatform: source }, { messages }, voice] = await Promise.all([
                client.database.players.get(guildId),
                ContextOps.locale(client, guildId),
                member.voice().catch((): null => null),
            ]);

            if (!client.manager.isUsable()) return interaction.respond(UtilsOps.autocomplete(messages.events.autocomplete.no.nodes));
            if (!voice) return interaction.respond(UtilsOps.autocomplete(messages.events.autocomplete.no.voiceChannel));

            const query: string = interaction.getInput();
            if (!query) return interaction.respond(UtilsOps.autocomplete(messages.events.autocomplete.no.query));

            // A slow search would miss Discord's window and fail the whole autocomplete: cap it to the time left, so it
            // answers with the "no tracks" notice instead.
            const result: QueryResult | null = await UtilsOps.timeout(
                client.manager.search({ query, source, requester: null }),
                AUTOCOMPLETE_BUDGET - (Date.now() - start),
            );

            const tracks: TrackStructure[] = result?.tracks ?? [];
            if (!tracks.length) return interaction.respond(UtilsOps.autocomplete(messages.events.autocomplete.no.tracks));

            await interaction.respond(
                tracks.slice(0, 25).map((track) => {
                    const duration: string = TrackOps.duration(track, messages);

                    return {
                        name: `${UtilsOps.truncate(track.info.title, 45)} (${duration}) - ${UtilsOps.truncate(track.info.author, 30)}`,
                        value: choiceValue(track),
                    };
                }),
            );
        },
    }),
};

@Declare({
    name: "play",
    description: "Play music with Stelle.",
    aliases: ["p"],
    integrationTypes: [ApplicationIntegrationType.GuildInstall],
    contexts: [InteractionContextType.Guild],
})
@StelleOptions({ cooldown: 5, category: StelleCategory.Music })
@Options(options)
@LocalesT("locales.play.name", "locales.play.description")
@Middlewares(["checkNodes", "checkVoiceChannel", "checkVoicePermissions", "checkBotVoiceChannel"])
export default class PlayCommand extends Command {
    public override async run(ctx: GuildCommandContext<typeof options>): Promise<MessageStructure | WebhookMessageStructure | void> {
        const { options, client, channelId, member } = ctx;
        const { query } = options;

        const { messages } = await ctx.locale();

        // The user picked an informative autocomplete notice, not a real track.
        if (query === AutocompleteNoticeValue) return ctx.errorReply(messages.commands.play.noResults, { ephemeral: true, content: "" });

        const me: GuildMember | null = await ctx.me().catch((): null => null);
        if (!me) return;

        const state: VoiceState | null = await member.voice().catch((): null => null);
        if (!state) return;

        const voice: AllGuildVoiceChannels | undefined = await state.channel();
        if (!voice) return;

        await ctx.deferReply();

        const { player, loadType, playlist, tracks } = await playQuery({
            client,
            query,
            voice,
            me,
            guildId: ctx.guildId,
            textId: channelId,
            requester: ctx.author,
            localeString: await ctx.localeString(),
        });

        // Shared "nothing to play" reply, reused by the empty/error/unknown load types and the empty-track guards below.
        const noResults = () =>
            ctx.editOrReply({
                flags: MessageFlags.Ephemeral,
                content: "",
                embeds: [{ color: EmbedColors.Red, description: messages.commands.play.noResults }],
            });

        switch (loadType) {
            case LoadType.Track:
            case LoadType.Search: {
                {
                    const track: TrackStructure | undefined = tracks.at(0);
                    if (!track) return noResults();

                    const embed = new Embed()
                        .setThumbnail(track.info.artworkUrl ?? undefined)
                        .setColor(client.config.color.success)
                        .setDescription(
                            messages.commands.play.embed.result({
                                duration: TrackOps.duration(track, messages),
                                requester: track.requester.id,
                                position: player.queue.tracks.findIndex((t) => t.info.identifier === track.info.identifier) + 1,
                                title: track.info.title,
                                url: track.info.uri,
                                volume: player.volume,
                            }),
                        )
                        .setTimestamp();

                    await ctx.editOrReply({ content: "", embeds: [embed] });
                }
                break;
            }

            case LoadType.Playlist: {
                {
                    const track: TrackStructure | undefined = tracks.at(0);
                    if (!track) return noResults();

                    const embed = new Embed()
                        .setColor(client.config.color.success)
                        .setThumbnail(track.info.artworkUrl ?? undefined)
                        .setDescription(
                            messages.commands.play.embed.playlist({
                                query,
                                playlist: playlist?.info.name ?? track.info.title,
                                requester: track.requester.id,
                                tracks: tracks.length,
                                volume: player.volume,
                            }),
                        )
                        .setTimestamp();

                    await ctx.editOrReply({ content: "", embeds: [embed] });
                }
                break;
            }

            default: {
                await noResults();
                break;
            }
        }
    }
}
