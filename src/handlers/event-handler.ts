import { Client } from "discord.js";
import fs from "fs";
import path from "path";
import { BotEvent, ExtendedClient } from "../types";
import { logger } from "../utils";

export function eventHandler(client: Client): void {
  const eventsPath = path.join(__dirname, "../events");
  const eventFiles = fs
    .readdirSync(eventsPath)
    .filter((file: string) => file.endsWith(".ts") || file.endsWith(".js"));

  for (const file of eventFiles) {
    const filePath = path.join(eventsPath, file);
    const { event } = require(filePath) as { event?: BotEvent };

    if (!event || !("name" in event) || !("execute" in event)) {
      logger.warning(`Invalid event file: ${file}`);
      continue;
    }

    const execute = event.execute as (
      client: ExtendedClient,
      ...args: any[]
    ) => Promise<void>;

    const listener = (...args: any[]): void => {
      void execute(client as ExtendedClient, ...args);
    };

    // Dynamic registration can't be typed against the ClientEvents map, so the
    // emitter is narrowed to just `on`/`once` here.
    const emitter = client as unknown as {
      on: (name: string, listener: (...args: any[]) => void) => void;
      once: (name: string, listener: (...args: any[]) => void) => void;
    };

    if (event.once) {
      emitter.once(event.name, listener);
    } else {
      emitter.on(event.name, listener);
    }
    logger.info(`Loaded event: ${event.name}`);
  }
}
