# Entry Hall Bot

A Discord bot that automatically verifies users based on message content requirements, assigns roles, and provides real-time logging.

## How to run locally

**Prerequisites**

- Container management system (optional)
- Node.js
- Appropriate `.env` variables

**Steps**

1. Clone this repo
2. Create `.env` file with the appropriate variables
3. Set up dependencies and run

```shell
npm i
npm run build
```

### With Docker (Recommended)

1. Build and run container

```shell
docker build -t discord-bot .
docker run --env-file .env --name entry-hall-bot discord-bot
```

## Commands

### `/scan`

**Description**: Scans recent messages in the monitor channel and processes any unverified messages.

**Usage**: `/scan`

**What it does**:

1. Fetches the last 100 messages from the MONITOR channel
2. Checks each message against verification requirements
3. For passing messages:
   - Skips users who are **already verified** (see note below)
   - Assigns VERIFIED role
   - Removes UNVERIFIED role
   - Deletes the message
   - Adds user to processed list
4. For failing messages:
   - Deletes the message
   - Adds user to failed list
5. Sends a summary reply to the command user:
   - Total processed and deleted count
   - Detailed list of passed users with their messages
   - Detailed list of failed users with reasons and messages
6. Sends batch welcome messages to CELEBRATION channel for passed users

> **Already-verified users are skipped.** Because the real-time `messageCreate`
> event handles messages as they are posted, running `/scan` could otherwise
> process a user a second time and post another welcome. Verification checks the
> VERIFIED role first, so a user is never role-assigned or announced twice. This
> is covered by unit tests.

**Output Example**:

```
📊 Summary:
• Processed: 2
• Deleted: 2

✅ Passed (1):
- **JohnDoe**
I'm a 25 year old woman from Texas, follow me on instagram @johndoe

❌ Failed (1):
- **BadUser** (missing terms (she/her, woman), missing source)
hello i like pizza
```

### `/prune`

**Description**: Kicks unverified members who have been in the server longer than 48 hours.

**Usage**: `/prune`

**What it does**:

1. Fetches all members in the server to ensure up-to-date data
2. Identifies members with the UNVERIFIED role
3. Checks each member's join date against the 48-hour threshold
4. Kicks all members who:
   - Have the UNVERIFIED role
   - Joined more than 48 hours ago
5. Sends a summary to the command user with:
   - Total members found
   - Successfully kicked count
   - Any errors encountered

**Output Example**:

```
✅ Pruned 5/5 unverified members.
```

Error Examples:

```
❌ Prune failed: I need Kick Members permission.
```

```
No unverified members found who joined over 48 hours ago.
```

**Important Notes**:

- Bot requires Kick Members permission
- Includes a 1-second delay between kicks to avoid rate limiting
- Kicked users receive a DM with the kick reason (if DMs are enabled)

## Events

### `ready`

**Trigger**: Once when the bot starts up

**What it does**:

- Logs that the bot has successfully logged in
- Delegates command registration to the `command-registrar` service
- Confirms command registration in console

**Why it's needed**: Discord requires slash commands to be registered via API before they can be used. This event ensures the command is available when the bot is running.

### `interactionCreate`

**Trigger**: Every time any user interaction occurs (slash commands, button clicks, etc.)

**What it does**:

- Filters for chat input (slash) command interactions only
- Checks if the command exists in the bot's command collection
- Executes the matching command if found
- Logs any unhandled command error

**Why it's needed**: This is the entry point for all slash command executions. Without it, users couldn't run `/scan`.

The user-facing error message is owned by the `runCommand` helper (see [Architecture](#architecture)), which inspects the interaction's deferred/replied state before responding. This means a command that throws _after_ `deferReply()` still gets a proper reply instead of leaving the user on a stuck "thinking..." state. This event only logs, so an error can never be reported twice.

### `messageCreate`

**Trigger**: Every time a message is sent in any channel the bot can see

**What it does**:

- Filters for:
  - Non-bot messages
  - Messages in a server (not DMs)
  - Messages in the MONITOR channel only
  - Users not in the excluded list
- Delegates to the `verification-service` (the same logic used by `/scan`):
  - **If message passes**: assigns VERIFIED, removes UNVERIFIED, deletes the message, then posts the welcome and a BOT-channel log
  - **If message fails**: deletes the message and posts a BOT-channel log

**Why it's needed**: This is the core real-time verification handler. It processes user messages instantly as they're posted.

> **Idempotency**: verification is guarded so a user who already has the VERIFIED role is never assigned roles or announced twice. This prevents the `/scan` command and the `messageCreate` event from both welcoming the same user when they run concurrently.

## Message Flow by Event/Command

### Real-time Verification (`messageCreate` event)

| Scenario | CELEBRATION Channel | BOT Channel                                    |
| -------- | ------------------- | ---------------------------------------------- |
| **Pass** | `Hi @user... 👋`    | `✅ Passed: username\n  "message..."`          |
| **Fail** | Nothing             | `❌ Failed: username - reason\n  "message..."` |

### Batch Scan (`/scan` command)

| Scenario | CELEBRATION Channel              | Command Reply           |
| -------- | -------------------------------- | ----------------------- |
| **Pass** | `Hi @user(s)...` (batch welcome) | Summary + detailed list |
| **Fail** | Nothing                          | Summary + detailed list |

### Prune (`/prune` command)

| Scenario       | Command Reply                                             |
| -------------- | --------------------------------------------------------- |
| **Success**    | ✅ Pruned X/Y unverified members.                         |
| **No members** | No unverified members found who joined over 48 hours ago. |
| **Error**      | ❌ Prune failed: [error message]                          |

## Automatic Registration

The bot automatically registers events and commands on startup with zero manual configuration:

### Event Handler (`event-handler.ts`)

- Automatically scans the `/events` directory
- Loads every `.ts` and `.js` file found
- Attaches events to the Discord client:
  - `once: true` events (like `ready`) run once
  - `once: false` events (like `messageCreate`) run every time
- No manual event registration needed - just add files to the folder

### Command Handler (`command-handler.ts`)

- Automatically scans the `/commands` directory
- Loads every command file found
- Stores commands in `client.commands` Map for quick access
- Commands are automatically available to the `interactionCreate` event
- No manual command registration needed - just add files to the folder

### Slash Command Registration (`command-registrar.ts`)

- Automatically registers the slash commands with Discord's API on startup
- Uses the Discord REST API to make commands available
- By default commands are registered **globally** (may take up to an hour to propagate)
- Set `DEV_GUILD_ID` to register to a single guild instead, which updates **instantly** during development

**Why automatic?** This design means you never need to manually register events or commands. Just drop a new `.ts` file in the `commands/` or `events/` folder and restart the bot - everything loads automatically.

## Architecture

The codebase is organised so that **domain logic lives in `services/`, transport and formatting live in `commands/` and `events/`, cross-cutting helpers live in `utils/`, and shared types live in `types/`.**

```
commands/          Thin entry points: validate input, call a service, render the reply
  scan.ts          → verification-service + announcer
  prune.ts         → prune-service

events/            Thin gateway handlers
  ready.ts         → command-registrar
  interaction-create.ts  → dispatches to commands/
  message-create.ts      → verification-service + announcer

services/          Domain logic (no Discord interaction plumbing)
  verification-service.ts  Single source of truth for verification (shared by scan + messageCreate)
  prune-service.ts         Kick candidates with throttling
  announcer.ts             All CELEBRATION / BOT channel posting
  command-registrar.ts     Slash command registration

utils/             Shared helpers
  command-runner.ts  Owns deferReply + the command error contract
  message-utils.ts   safeDelete, previewMessage, isScannableMessage
  outcomes.ts        Summaries derived from verification outcomes
  channels.ts        fetchTextChannel (typed channel lookup)

types/             Every shared interface/type (BotEvent, BotCommand, VerificationOutcome, ...)
```

The key benefit: verification is implemented **once** in `verification-service.ts`, so the `/scan` command and the `messageCreate` event can never drift apart — which is what previously caused the same user to receive duplicate welcome messages.

### `utils/command-runner.ts`

Every command body runs through `runCommand(interaction, work)`, which:

1. Calls `interaction.deferReply()`
2. Runs the command's work
3. On failure, replies with an error — using `editReply` if the interaction was already deferred/replied, otherwise `reply` with an ephemeral flag

This centralises the error contract so commands don't each re-implement `try/catch`, and users are never left on a stuck "thinking..." state.

## Testing

Services are unit tested with [Vitest](https://vitest.dev/). Tests live next to the code as `*.test.ts` and use light structural mocks for discord.js objects (see `src/test/factories.ts`).

```shell
npm test          # run once
npm run test:watch  # watch mode
```

The suite covers, among other things, the **idempotency guard** in `verification-service.ts` — that a user who is already verified is skipped, and that two concurrent verifications of the same user result in exactly one pass.

## Environment Variables

| Variable                       | Required | Description                                                                             |
| ------------------------------ | -------- | --------------------------------------------------------------------------------------- |
| `DISCORD_TOKEN`                | Yes      | Bot token                                                                               |
| `VERIFIED_ROLE_ID`             | Yes      | Role granted on successful verification                                                 |
| `UNVERIFIED_ROLE_ID`           | Yes      | Role removed on successful verification                                                 |
| `MONITOR_CHANNEL_ID`           | Yes      | Channel scanned for verification messages                                               |
| `CELEBRATION_CHANNEL_ID`       | Yes      | Channel for public welcome messages                                                     |
| `BOT_CHANNEL_ID`               | Yes      | Channel for real-time pass/fail logs                                                    |
| `INTRODUCTIONS_CHANNEL_ID`     | Yes      | Linked in welcome messages                                                              |
| `CHAT_CHANNEL_ID`              | Yes      | Linked in welcome messages                                                              |
| `EXCLUDED_USERS`               | No       | Comma-separated usernames to ignore                                                     |
| `ACCOUNT_AGE_REQUIREMENT_DAYS` | No       | Minimum account age (default `30`)                                                      |
| `UNVERIFIED_PRUNE_DAYS`        | No       | Prune threshold in days (default `2`)                                                   |
| `DEV_GUILD_ID`                 | No       | When set, slash commands register to this guild for instant updates instead of globally |
