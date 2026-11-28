# Architecture

Domain logic lives in `services/`, transport and formatting live in `commands/` and `events/`, cross-cutting helpers live in `utils/`, and shared types live in `types/`.

```
commands/          Thin entry points: validate input, call a service, render the reply
  scan.ts          verification-service and announcer
  prune.ts         prune-service

events/            Thin gateway handlers
  ready.ts         command-registrar
  interaction-create.ts  dispatches to commands/
  message-create.ts      verification-service and announcer

services/          Domain logic without Discord interaction plumbing
  verification-service.ts  Single source of truth for verification
  prune-service.ts         Kick candidates with throttling
  announcer.ts             All CELEBRATION and BOT channel posting
  command-registrar.ts     Slash command registration

utils/             Shared helpers
  command-runner.ts  deferReply and the command error contract
  message-utils.ts   safeDelete, previewMessage, isScannableMessage
  outcomes.ts        Summaries derived from verification outcomes
  channels.ts        fetchTextChannel
  verification.ts    Requirement checks and failure reasons

types/             Shared interfaces and types
```

Shared verification in `verification-service.ts` is what lets `/scan` and `messageCreate` use identical rules.
See [verification](./verification.md) for the guard that prevents duplicate welcomes.

## Automatic registration

The bot registers events and commands at startup without manual wiring.

### Event handler

- Scans the `events/` directory.
- Loads every `.ts` and `.js` file.
- Attaches events to the client, running `once: true` handlers once and `once: false` handlers on every event.

### Command handler

- Scans the `commands/` directory.
- Loads every command file.
- Stores commands in `client.commands` for the `interactionCreate` event.

### Command registrar

- Registers slash commands with the Discord REST API at startup.
- Registers globally by default, which can take up to an hour to propagate.
- Set `DEV_GUILD_ID` to register to a single guild for instant updates during development.

## Command runner

Every command body runs through `runCommand(interaction, work)`.

1. Calls `interaction.deferReply()`.
2. Runs the command's work.
3. On failure, replies with an error, using `editReply` when the interaction is already deferred or replied and an ephemeral `reply` otherwise.

This centralises the error contract and prevents stuck "thinking..." states.
