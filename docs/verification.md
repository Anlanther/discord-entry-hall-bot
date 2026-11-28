# Verification

Verification is implemented once in `src/services/verification-service.ts` and shared by the real-time `messageCreate` event and the `/scan` command.
This keeps the two entry points from drifting apart.

## Requirements

A monitor-channel message passes when all of these are true:

- The content matches `TERMS_REGEX` in `src/config/regex.ts` (for example `woman`, `she`, `her`, `they`, `them`, `any`).
- The content matches `SOURCE_REGEX` (for example `instagram`, `email`, `google`, or an `@handle`).
- The message has at least four lines.
- The author's account is at least `ACCOUNT_AGE_REQUIREMENT_DAYS` old (default `30` days).

## What happens on a pass

When the message passes and the member can be fetched, the bot:

1. Adds the VERIFIED role.
2. Removes the UNVERIFIED role.
3. Deletes the monitor message when it has Manage Messages permission.
4. Returns a `passed` outcome so the caller can welcome the user.

## Outcomes

- `passed`: the message met the requirements and roles were assigned.
- `failed`: the message did not meet the requirements, the member could not be fetched, or role assignment failed.
- `skipped`: the user was already verified, a verification was already in progress, or the bot lacks Manage Roles permission.

## Idempotency guard

A user must never be role-assigned or welcomed twice, even when `/scan` and `messageCreate` overlap or when a user posts several messages in quick succession.

The guard has two parts:

- `inFlightUserIds` is claimed synchronously, before any `await`, so two concurrent handlers cannot both proceed for the same user.
- `verifiedUserIds` records users this process has already verified.

The guard does not rely on `member.roles.cache`.
discord.js updates the cached member asynchronously after `roles.add()`: it returns an updated clone and the cache only catches up when the `GUILD_MEMBER_UPDATE` gateway event arrives.
Relying on that cache left a window where later messages from the same user were verified and welcomed again, which produced duplicate celebration messages with distinct message IDs.

The VERIFIED role is still checked as the source of truth for users verified before the current process started.
Users verified before startup are skipped, and the in-process set is not used for them so that later role removal can allow re-verification.

### Deployment note

The guard uses in-process state.
It guarantees one welcome per user for a single bot process.
Running multiple replicas against the same guild requires shared coordination, such as a database claim.
