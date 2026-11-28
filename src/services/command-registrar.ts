import { REST, Routes } from "discord.js";
import { getDiscordToken } from "../config/constants";
import { ExtendedClient } from "../types";
import { logger } from "../utils";

// Global registration can take up to an hour to propagate; set DEV_GUILD_ID for instant updates.
export async function registerCommands(client: ExtendedClient): Promise<void> {
  const applicationId = client.user?.id;
  if (!applicationId) {
    throw new Error("Client user is not available");
  }

  const commands = client.commands;
  if (!commands) {
    throw new Error("Client commands not found");
  }

  const body = Array.from(commands.values()).map((cmd) => ({
    name: cmd.name,
    description: cmd.description,
  }));

  const rest = new REST({ version: "10" }).setToken(getDiscordToken());
  const guildId = process.env.DEV_GUILD_ID;

  const route = guildId
    ? Routes.applicationGuildCommands(applicationId, guildId)
    : Routes.applicationCommands(applicationId);

  await rest.put(route, { body });
  logger.success(
    `Registered ${body.length} slash command(s)${
      guildId ? ` to guild ${guildId}` : " globally"
    }`,
  );
}
