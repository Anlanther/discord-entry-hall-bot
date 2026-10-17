import { Client } from "discord.js";
import { CHANNELS } from "../config/constants";
import { FailedUser, ProcessedUser } from "../types";
import { fetchTextChannel, logger, messages } from "../utils";

/** Publishes a real-time pass: public welcome plus a BOT-channel log. */
export async function announcePass(
  client: Client,
  user: ProcessedUser,
): Promise<void> {
  const celebrationChannel = await fetchTextChannel(
    client,
    CHANNELS.CELEBRATION,
  );
  if (celebrationChannel) {
    await celebrationChannel.send(messages.getSuccessMessage(user.id));
  } else {
    logger.warning("Celebration channel not found; skipping welcome message");
  }

  await sendBotLog(client, messages.getRealtimePassMessage(user));
  logger.success(`Verified ${user.username}`);
}

/** Publishes a real-time failure to the BOT channel. */
export async function announceFail(
  client: Client,
  user: FailedUser,
): Promise<void> {
  await sendBotLog(client, messages.getRealtimeFailMessage(user));
}

/** Publishes a batch welcome for all users processed by `/scan`. */
export async function announceBatch(
  client: Client,
  users: ProcessedUser[],
): Promise<void> {
  const celebrationChannel = await fetchTextChannel(
    client,
    CHANNELS.CELEBRATION,
  );
  if (!celebrationChannel) {
    logger.warning("Celebration channel not found; skipping welcome message");
    return;
  }

  const mentions = users.map((u) => `<@${u.id}>`);
  await celebrationChannel.send(messages.getBatchSuccessMessage(mentions));
  logger.success(
    `Sent congratulations to ${users.length} user(s): ${users
      .map((u) => u.username)
      .join(", ")}`,
  );
}

async function sendBotLog(client: Client, content: string): Promise<void> {
  const botChannel = await fetchTextChannel(client, CHANNELS.BOT);
  if (botChannel) {
    await botChannel.send(content);
  } else {
    logger.warning("BOT channel not found; skipping log message");
  }
}
