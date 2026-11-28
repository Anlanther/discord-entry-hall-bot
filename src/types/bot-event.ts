import type { ClientEvents } from "discord.js";
import { ExtendedClient } from "./extended-client";

export interface BotEvent<
  TName extends keyof ClientEvents = keyof ClientEvents,
> {
  name: TName;
  once: boolean;
  execute: (
    client: ExtendedClient,
    ...args: ClientEvents[TName]
  ) => Promise<void>;
}
