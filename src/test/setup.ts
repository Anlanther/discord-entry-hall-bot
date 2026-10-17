import { vi } from "vitest";

// The constants module reads these at import time, so they must exist before
// any module under test (which imports constants) is loaded.
process.env.DISCORD_TOKEN ??= "test-token";
process.env.VERIFIED_ROLE_ID ??= "verified-role";
process.env.UNVERIFIED_ROLE_ID ??= "unverified-role";
process.env.MONITOR_CHANNEL_ID ??= "monitor-channel";
process.env.CELEBRATION_CHANNEL_ID ??= "celebration-channel";
process.env.BOT_CHANNEL_ID ??= "bot-channel";
process.env.INTRODUCTIONS_CHANNEL_ID ??= "introductions-channel";
process.env.CHAT_CHANNEL_ID ??= "chat-channel";

// Keep test output focused on assertions.
vi.mock("../utils/logger", () => ({
  logger: {
    info: vi.fn(),
    success: vi.fn(),
    warning: vi.fn(),
    error: vi.fn(),
    debug: vi.fn(),
  },
}));
