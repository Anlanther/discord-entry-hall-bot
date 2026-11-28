import { ChatInputCommandInteraction, MessageFlags } from "discord.js";
import { logger } from "./logger";

// Defers the reply and owns the failure reply so commands never get stuck "thinking".
export async function runCommand(
  interaction: ChatInputCommandInteraction,
  work: () => Promise<void>,
): Promise<void> {
  try {
    await interaction.deferReply();
    await work();
  } catch (error) {
    logger.error(`Command "${interaction.commandName}" failed:`, error);
    await reportCommandFailure(interaction);
  }
}

async function reportCommandFailure(
  interaction: ChatInputCommandInteraction,
): Promise<void> {
  const content = "❌ Something went wrong while running this command.";
  try {
    if (interaction.deferred || interaction.replied) {
      await interaction.editReply(content);
    } else {
      await interaction.reply({ content, flags: MessageFlags.Ephemeral });
    }
  } catch (error) {
    logger.error("Failed to report command error:", error);
  }
}
