import { ChatInputCommandInteraction, Client } from "discord.js";
import { ROLES } from "../config/constants";
import { BotCommand } from "../types";
import { pruneUnverifiedMembers } from "../services/prune-service";
import { canKickMembers, logger, messages, runCommand } from "../utils";

export const command: BotCommand = {
  name: "prune",
  description: "Kick unverified members who joined over 48 hours ago",

  async execute(
    interaction: ChatInputCommandInteraction,
    _client: Client,
  ): Promise<void> {
    logger.info("Prune command received!");

    await runCommand(interaction, async () => {
      const guild = interaction.guild;
      if (!guild) {
        await interaction.editReply(
          messages.pruneError("This command can only be used in a server."),
        );
        return;
      }

      const botMember = guild.members.me;
      if (!botMember || !canKickMembers(botMember)) {
        await interaction.editReply(
          messages.pruneError("I need Kick Members permission."),
        );
        return;
      }

      const targetRole = guild.roles.cache.get(ROLES.UNVERIFIED);
      if (!targetRole) {
        await interaction.editReply(
          messages.pruneError("Target role not found."),
        );
        return;
      }

      const summary = await pruneUnverifiedMembers(
        guild,
        targetRole.id,
        interaction.user.tag,
      );
      logger.info(`Found ${summary.total} members to kick`);

      await interaction.editReply(
        summary.total === 0
          ? messages.pruneNoMembers(targetRole.name)
          : messages.pruneSuccess(
              summary.kicked,
              summary.total,
              targetRole.name,
            ),
      );
      logger.success(
        `Pruned ${summary.kicked}/${summary.total} unverified members`,
      );
    });
  },
};
