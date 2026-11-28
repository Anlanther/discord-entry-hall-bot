import dotenv from "dotenv";

dotenv.config();

function getEnvVariable(key: string): string {
  const value = process.env[key];
  if (!value) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return value;
}

function getEnvNumber(key: string, defaultValue: number): number {
  const value = process.env[key];
  if (!value) {
    return defaultValue;
  }
  const num = parseInt(value, 10);
  if (isNaN(num)) {
    throw new Error(`Invalid number for environment variable: ${key}`);
  }
  return num;
}

function getEnvArray(key: string): string[] {
  const value = process.env[key];
  if (!value) {
    return [];
  }
  return value.split(",").filter((item) => item.trim().length > 0);
}

export function getDiscordToken(): string {
  return getEnvVariable("DISCORD_TOKEN");
}

export const ROLES = {
  VERIFIED: getEnvVariable("VERIFIED_ROLE_ID"),
  UNVERIFIED: getEnvVariable("UNVERIFIED_ROLE_ID"),
} as const;

export const CHANNELS = {
  MONITOR: getEnvVariable("MONITOR_CHANNEL_ID"),
  CELEBRATION: getEnvVariable("CELEBRATION_CHANNEL_ID"),
  BOT: getEnvVariable("BOT_CHANNEL_ID"),
  INTRODUCTIONS: getEnvVariable("INTRODUCTIONS_CHANNEL_ID"),
  CHAT: getEnvVariable("CHAT_CHANNEL_ID"),
} as const;

export const EXCLUDED_USERS: string[] = getEnvArray("EXCLUDED_USERS");

const ACCOUNT_AGE_REQUIREMENT_DAYS = getEnvNumber(
  "ACCOUNT_AGE_REQUIREMENT_DAYS",
  30,
);
export const ACCOUNT_AGE_REQUIREMENT_MS: number =
  ACCOUNT_AGE_REQUIREMENT_DAYS * 24 * 60 * 60 * 1000;

const UNVERIFIED_PRUNE_DAYS = getEnvNumber("UNVERIFIED_PRUNE_DAYS", 2);
export const UNVERIFIED_PRUNE_PERIOD_MS: number =
  UNVERIFIED_PRUNE_DAYS * 24 * 60 * 60 * 1000;

export type RoleId = (typeof ROLES)[keyof typeof ROLES];
export type ChannelId = (typeof CHANNELS)[keyof typeof CHANNELS];

export function validateConfig(): void {
  const requiredVars = [
    "DISCORD_TOKEN",
    "VERIFIED_ROLE_ID",
    "UNVERIFIED_ROLE_ID",
    "MONITOR_CHANNEL_ID",
    "CELEBRATION_CHANNEL_ID",
    "BOT_CHANNEL_ID",
  ];

  const missingVars = requiredVars.filter((key) => !process.env[key]);

  if (missingVars.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missingVars.join(", ")}`,
    );
  }

  console.log("✅ Configuration validated successfully");
}
