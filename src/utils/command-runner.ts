import { ChatInputCommandInteraction, MessageFlags } from "discord.js";
import { logger } from "./logger";

/**
 * Runs a command body: defers the reply, executes the work, and owns the
 * error contract for commands. Because the failure reply respects the
 * interaction's deferred/replied state, users are never left on a stuck
 * "thinking..." state when a command throws after deferring.
 */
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
