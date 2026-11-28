# Configuration

Configuration is read from environment variables in `src/config/constants.ts`.
A `.env` file at the repository root is loaded by `dotenv`.

| Variable | Required | Description |
| --- | --- | --- |
| `DISCORD_TOKEN` | Yes | Bot token. |
| `VERIFIED_ROLE_ID` | Yes | Role granted on successful verification. |
| `UNVERIFIED_ROLE_ID` | Yes | Role removed on successful verification. |
| `MONITOR_CHANNEL_ID` | Yes | Channel scanned for verification messages. |
| `CELEBRATION_CHANNEL_ID` | Yes | Channel for public welcome messages. |
| `BOT_CHANNEL_ID` | Yes | Channel for real-time pass and fail logs. |
| `INTRODUCTIONS_CHANNEL_ID` | Yes | Channel linked in welcome messages. |
| `CHAT_CHANNEL_ID` | Yes | Channel linked in welcome messages. |
| `EXCLUDED_USERS` | No | Comma-separated usernames to ignore. |
| `ACCOUNT_AGE_REQUIREMENT_DAYS` | No | Minimum account age in days. Defaults to `30`. |
| `UNVERIFIED_PRUNE_DAYS` | No | Prune threshold in days. Defaults to `2`. |
| `DEV_GUILD_ID` | No | Registers slash commands to one guild for instant updates instead of globally. |

Startup validates the required variables and exits if any are missing.
