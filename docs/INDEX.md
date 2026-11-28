# Documentation Index

Index of all documentation in this folder.
Keep this file up to date whenever documents are added, renamed, or removed.

## Root

| Document | Summary |
| --- | --- |
| [architecture.md](./architecture.md) | Layered codebase organisation, directory responsibilities, automatic event and command registration, and the command runner error contract. |
| [commands.md](./commands.md) | Detailed behaviour, output examples, and permission notes for the `/scan` and `/prune` slash commands. |
| [configuration.md](./configuration.md) | Required and optional environment variables that configure roles, channels, thresholds, and slash command registration. |
| [events.md](./events.md) | Gateway events handled by the bot and the message flow for real-time verification, batch scans, and pruning. |
| [testing.md](./testing.md) | Vitest setup, how to run the suite, and the behaviours covered by the unit tests. |
| [verification.md](./verification.md) | Message requirements, role assignment, outcome states, and the idempotency guard that prevents duplicate welcomes. |
