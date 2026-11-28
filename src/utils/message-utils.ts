import { Message } from "discord.js";
import { CHANNELS, EXCLUDED_USERS } from "../config/constants";
import { logger } from "./logger";

export const MESSAGE_PREVIEW_LENGTH = 100;

export function previewMessage(content: string): string {
  return content.substring(0, MESSAGE_PREVIEW_LENGTH);
}

// Swallows delete failures so one bad message does not abort a batch.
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

export function isScannableMessage(message: Message): boolean {
  return (
    !message.author.bot &&
    Boolean(message.guild) &&
    message.channelId === CHANNELS.MONITOR &&
    !EXCLUDED_USERS.includes(message.author.username)
  );
}
