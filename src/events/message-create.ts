import { Message } from "discord.js";
import { announceFail, announcePass } from "../services/announcer";
import { verifyMessage } from "../services/verification-service";
import { BotEvent, ExtendedClient } from "../types";
import { isScannableMessage, logger } from "../utils";

export const event: BotEvent<"messageCreate"> = {
  name: "messageCreate",
  once: false,

  async execute(client: ExtendedClient, message: Message): Promise<void> {
    try {
      if (!isScannableMessage(message)) return;

      const botMember = message.guild?.members.me;
      if (!botMember) return;

      const outcome = await verifyMessage(message, botMember);

      if (outcome.status === "passed") {
        await announcePass(client, outcome.user);
      } else if (outcome.status === "failed") {
        await announceFail(client, outcome.user);
      }
    } catch (error) {
      logger.error("Message create error:", error);
    }
  },
};
