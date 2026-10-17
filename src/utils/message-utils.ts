import { Message } from "discord.js";
import { CHANNELS, EXCLUDED_USERS } from "../config/constants";
import { logger } from "./logger";

export const MESSAGE_PREVIEW_LENGTH = 100;

/** Truncates message content for inclusion in logs and summaries. */
export function previewMessage(content: string): string {
  return content.substring(0, MESSAGE_PREVIEW_LENGTH);
}

/**
 * Deletes a message, swallowing and logging any failure so one bad delete does
 * not abort the rest of a batch. Returns whether the message was deleted.
 */
export async function safeDelete(message: Message): Promise<boolean> {
  try {
    await message.delete();
    return true;
  } catch (error) {
    logger.error(
      `Failed to delete message ${message.id}: ${(error as Error).message}`,
    );
    return false;
  }
}

/** Whether a message is one the bot should act on (monitor channel, not excluded). */
export function isScannableMessage(message: Message): boolean {
  return (
    !message.author.bot &&
    Boolean(message.guild) &&
    message.channelId === CHANNELS.MONITOR &&
    !EXCLUDED_USERS.includes(message.author.username)
  );
}
