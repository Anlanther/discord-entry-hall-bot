import type { ClientEvents } from "discord.js";
import { ExtendedClient } from "./extended-client";

/**
 * A gateway event handler. `name` is constrained to discord.js event names so
 * `execute` receives the correctly typed event arguments, and the client is
 * always passed first as an `ExtendedClient`.
 */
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
