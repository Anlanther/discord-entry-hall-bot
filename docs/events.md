# Events

Events live in `src/events/` and are loaded automatically at startup.

## `ready`

Runs once when the bot starts.

- Logs that the bot logged in.
- Delegates slash command registration to the `command-registrar` service.
- Confirms registration in the console.

Discord requires slash commands to be registered through the API before they can be used.

## `interactionCreate`

Runs on every interaction.

- Filters for chat input (slash) commands.
- Looks up the command in `client.commands`.
- Executes the matching command.
- Logs any unhandled command error.

User-facing error replies are owned by the `runCommand` helper, which inspects the interaction's deferred and replied state before responding.
This keeps users from being left on a stuck "thinking..." state when a command throws after deferring.

## `messageCreate`

Runs for every message the bot can see.

It filters for non-bot messages in a guild, in the MONITOR channel, from users not in `EXCLUDED_USERS`.

On a pass it assigns VERIFIED, removes UNVERIFIED, deletes the message, and posts the welcome plus a BOT-channel log.
On a failure it deletes the message and posts a BOT-channel log.

See [verification](./verification.md) for the guard that prevents duplicate welcomes when this event overlaps with `/scan`.

## Message flow

### Real-time verification

| Scenario | CELEBRATION channel | BOT channel |
| --- | --- | --- |
| **Pass** | `Hi @user... 👋` | `✅ Passed: username` plus the message preview |
| **Fail** | Nothing | `❌ Failed: username` plus the reason and preview |

### Batch scan

| Scenario | CELEBRATION channel | Command reply |
| --- | --- | --- |
| **Pass** | Batch welcome for all passed users | Summary plus detailed list |
| **Fail** | Nothing | Summary plus detailed list |

### Prune

| Scenario | Command reply |
| --- | --- |
| **Success** | ✅ Pruned X/Y unverified members. |
| **No members** | No unverified members found who joined over 48 hours ago. |
| **Error** | ❌ Prune failed: [error message] |
