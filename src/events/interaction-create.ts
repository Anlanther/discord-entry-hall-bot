import { BotEvent, ExtendedClient } from "../types";
import { logger } from "../utils";

export const event: BotEvent<"interactionCreate"> = {
  name: "interactionCreate",
  once: false,

  // The user-facing error contract is owned by `runCommand` inside each
  // command; this guard only logs, so a command can never be reported twice.
  async execute(client: ExtendedClient, interaction): Promise<void> {
    if (!interaction.isChatInputCommand()) return;

    const command = client.commands?.get(interaction.commandName);
    if (!command) return;

    try {
      await command.execute(interaction, client);
    } catch (error) {
      logger.error(`Error executing ${interaction.commandName}:`, error);
    }
  },
};
