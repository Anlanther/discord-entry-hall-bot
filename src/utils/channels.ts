import { Client, TextChannel } from "discord.js";

/** Fetches a channel and narrows it to a `TextChannel`, or returns `null`. */
export async function fetchTextChannel(
  client: Client,
  channelId: string,
): Promise<TextChannel | null> {
  const channel = await client.channels.fetch(channelId).catch(() => null);
  return channel instanceof TextChannel ? channel : null;
}
