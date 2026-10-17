import { GuildMember, Message } from "discord.js";
import { ROLES } from "../config/constants";
import { ProcessedUser, VerificationOutcome } from "../types";
import {
  canManageMessages,
  canManageRoles,
  checkMessageRequirements,
  getFailureReason,
  logger,
  previewMessage,
  safeDelete,
} from "../utils";

/**
 * Evaluates a single monitor-channel message and, when it passes, assigns the
 * verified role. This is the single source of truth for verification, shared by
 * the real-time `messageCreate` event and the `/scan` command.
 *
 * The "already verified" guard ensures a user can never be verified or
 * announced twice, regardless of how the two entry points interleave.
 */
export async function verifyMessage(
  message: Message,
  botMember: GuildMember,
): Promise<VerificationOutcome> {
  const canDelete = canManageMessages(botMember);
  const canAssign = canManageRoles(botMember);
  const username = message.author.username;
  const originalMessage = previewMessage(message.content);

  const { meetsAllConditions } = checkMessageRequirements(
    message.content,
    message.author,
  );

  if (!meetsAllConditions) {
    const deleted = canDelete ? await safeDelete(message) : false;
    return {
      status: "failed",
      user: {
        username,
        reason: getFailureReason(message.content, message.author),
        originalMessage,
      },
      deleted,
    };
  }

  const member = await message.guild?.members
    .fetch(message.author.id)
    .catch(() => null);

  if (!member) {
    const deleted = canDelete ? await safeDelete(message) : false;
    return {
      status: "failed",
      user: { username, reason: "could not fetch member", originalMessage },
      deleted,
    };
  }

  const processedUser: ProcessedUser = {
    id: message.author.id,
    username,
    originalMessage,
  };

  // Idempotency guard: never assign roles or announce a user who is already
  // verified (e.g. when the real-time handler raced with the scan).
  if (member.roles.cache.has(ROLES.VERIFIED)) {
    const deleted = canDelete ? await safeDelete(message) : false;
    return { status: "skipped", user: processedUser, deleted };
  }

  if (!canAssign) {
    return { status: "skipped", user: processedUser, deleted: false };
  }

  try {
    await member.roles.add(ROLES.VERIFIED);
    await member.roles.remove(ROLES.UNVERIFIED);
  } catch (error) {
    logger.error(
      `Failed to assign roles to ${username}: ${(error as Error).message}`,
    );
    const deleted = canDelete ? await safeDelete(message) : false;
    return {
      status: "failed",
      user: { username, reason: "failed to assign roles", originalMessage },
      deleted,
    };
  }

  const deleted = canDelete ? await safeDelete(message) : false;
  return { status: "passed", user: processedUser, deleted };
}
