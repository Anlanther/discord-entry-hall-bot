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

// Synchronously claimed before any await; prevents concurrent verification of the same user.
const inFlightUserIds = new Set<string>();

// discord.js updates the member role cache asynchronously after roles.add().
const verifiedUserIds = new Set<string>();

export function resetVerificationGuard(): void {
  inFlightUserIds.clear();
  verifiedUserIds.clear();
}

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

  const userId = message.author.id;
  const processedUser: ProcessedUser = {
    id: userId,
    username,
    originalMessage,
  };

  // Claim before any await so concurrent handlers cannot both proceed.
  if (verifiedUserIds.has(userId) || inFlightUserIds.has(userId)) {
    const deleted = canDelete ? await safeDelete(message) : false;
    return { status: "skipped", user: processedUser, deleted };
  }
  inFlightUserIds.add(userId);

  try {
    const member = await message.guild?.members.fetch(userId).catch(() => null);

    if (!member) {
      const deleted = canDelete ? await safeDelete(message) : false;
      return {
        status: "failed",
        user: { username, reason: "could not fetch member", originalMessage },
        deleted,
      };
    }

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

    verifiedUserIds.add(userId);
    const deleted = canDelete ? await safeDelete(message) : false;
    return { status: "passed", user: processedUser, deleted };
  } finally {
    inFlightUserIds.delete(userId);
  }
}
