import { registerCommands } from "../services/command-registrar";
import { BotEvent, ExtendedClient } from "../types";
import { logger } from "../utils";

export const event: BotEvent<"clientReady"> = {
  name: "clientReady",
  once: true,

  async execute(client: ExtendedClient): Promise<void> {
    logger.success(`Bot logged in as ${client.user?.tag}`);

    try {
      await registerCommands(client);
    } catch (error) {
      logger.error("Failed to register slash commands:", error);
    }
  },
};
