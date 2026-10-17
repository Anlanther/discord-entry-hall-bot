import { ChatInputCommandInteraction, Client } from "discord.js";

export interface BotCommand {
  name: string;
  description: string;
  execute: (
    interaction: ChatInputCommandInteraction,
    client: Client,
  ) => Promise<void>;
}
