import { BotEvent, ExtendedClient } from "../types";
import { logger } from "../utils";

export const event: BotEvent<"interactionCreate"> = {
  name: "interactionCreate",
  once: false,

  // Commands own user-facing errors; this guard only logs.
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
