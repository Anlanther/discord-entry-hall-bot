import { Client, GatewayIntentBits, Partials } from "discord.js";
import dotenv from "dotenv";
import { validateConfig, getDiscordToken } from "./config/constants";
import { commandHandler } from "./handlers/command-handler";
import { eventHandler } from "./handlers/event-handler";
import { ExtendedClient } from "./types";
import { logger } from "./utils";

dotenv.config();

try {
  validateConfig();
} catch (error) {
  logger.error("Configuration error:", error);
  process.exit(1);
}

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
  ],
  partials: [Partials.Channel],
}) as ExtendedClient;

commandHandler(client);
eventHandler(client);

let token: string;
try {
  token = getDiscordToken();
} catch (error) {
  logger.error("DISCORD_TOKEN is not set in environment variables");
  process.exit(1);
}

client.login(token);

process.on("unhandledRejection", (error: Error) => {
  logger.error("Unhandled promise rejection:", error);
});

process.on("uncaughtException", (error: Error) => {
  logger.error("Uncaught exception:", error);
});
