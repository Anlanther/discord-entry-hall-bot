import { ChatInputCommandInteraction, Client } from "discord.js";
import { CHANNELS } from "../config/constants";
import { BotCommand, VerificationOutcome } from "../types";
import { announceBatch } from "../services/announcer";
import { verifyMessage } from "../services/verification-service";
import {
  fetchTextChannel,
  getFailedUsers,
  getPassedUsers,
  isScannableMessage,
  logger,
  messages,
  runCommand,
  summarizeOutcomes,
} from "../utils";

export const command: BotCommand = {
  name: "scan",
  description: "Scan recent messages in this channel and update roles",

  async execute(
    interaction: ChatInputCommandInteraction,
    client: Client,
  ): Promise<void> {
    logger.info("Scan command received!");

    await runCommand(interaction, async () => {
      const targetChannel = await fetchTextChannel(client, CHANNELS.MONITOR);
      if (!targetChannel) {
        await interaction.editReply("Could not find the monitor channel.");
        return;
      }

      const botMember = interaction.guild?.members.me;
      if (!botMember) {
        await interaction.editReply(
          "This command can only be used in a server.",
        );
        return;
      }

      const messagesList = await targetChannel.messages.fetch({ limit: 100 });
      logger.info(`Found ${messagesList.size} messages`);

      // Process sequentially so a user who posted multiple messages is verified
      // once: after the first message is handled the member cache reflects the
      // verified role and the remaining messages are skipped by the guard.
      const outcomes: VerificationOutcome[] = [];
      for (const message of messagesList.values()) {
        if (!isScannableMessage(message)) continue;
        outcomes.push(await verifyMessage(message, botMember));
      }

      const summary = summarizeOutcomes(outcomes);
      const processedUsers = getPassedUsers(outcomes);
      const failedUsers = getFailedUsers(outcomes);

      await interaction.editReply(messages.getScanSummary(summary));

      if (processedUsers.length) {
        await interaction.followUp(
          messages.getPassSummary(processedUsers).substring(0, 2000),
        );
        await announceBatch(client, processedUsers);
      }

      if (failedUsers.length) {
        await interaction.followUp(
          messages.getFailSummary(failedUsers).substring(0, 2000),
        );
      }
    });
  },
};
