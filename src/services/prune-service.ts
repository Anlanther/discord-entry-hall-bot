import { Guild } from "discord.js";
import { UNVERIFIED_PRUNE_PERIOD_MS } from "../config/constants";
import { PruneSummary } from "../types";
import { logger } from "../utils";

const KICK_THROTTLE_MS = 1000;

/**
 * Kicks every member holding the given role who joined before the prune
 * threshold. Kicks are throttled to avoid rate limiting and each failure is
 * logged without aborting the rest of the batch.
 */
export async function pruneUnverifiedMembers(
  guild: Guild,
  roleId: string,
  actorTag: string,
): Promise<PruneSummary> {
  await guild.members.fetch();

  const cutoff = Date.now() - UNVERIFIED_PRUNE_PERIOD_MS;
  const candidates = [...guild.members.cache.values()].filter(
    (member) =>
      member.roles.cache.has(roleId) &&
      member.joinedTimestamp !== null &&
      member.joinedTimestamp <= cutoff,
  );

  let kicked = 0;
  let failed = 0;

  for (const member of candidates) {
    try {
      await member.kick(`Pruned by ${actorTag} - Unverified >48 hours`);
      kicked++;
      logger.info(`Kicked ${member.user.tag}`);
    } catch (error) {
      failed++;
      logger.error(`Failed to kick ${member.user.tag}:`, error);
    }

    if (kicked + failed < candidates.length) {
      await delay(KICK_THROTTLE_MS);
    }
  }

  return { total: candidates.length, kicked, failed };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
