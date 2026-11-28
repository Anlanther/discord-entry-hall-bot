# Commands

Commands live in `src/commands/` and are loaded automatically at startup.

## `/scan`

Scans recent monitor-channel messages and processes any unverified messages.

Steps:

1. Fetch the last 100 messages from the MONITOR channel.
2. Check each message against the verification requirements.
3. For passing messages, skip users who are already verified, assign roles, delete the message, and add the user to the processed list.
4. For failing messages, delete the message and add the user to the failed list.
5. Reply to the command user with processed and deleted counts plus detailed lists of passed and failed users.
6. Post a batch welcome to the CELEBRATION channel for passed users.

Already-verified users are skipped.
See [verification](./verification.md) for the idempotency guard that prevents `/scan` and `messageCreate` from welcoming the same user twice.

Example reply:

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

## `/prune`

Kicks unverified members who joined longer ago than the prune threshold.

Steps:

1. Fetch all members to ensure up-to-date data.
2. Identify members with the UNVERIFIED role.
3. Compare each member's join date against `UNVERIFIED_PRUNE_DAYS` (default `2` days).
4. Kick members who have the UNVERIFIED role and joined before the threshold.
5. Reply with the total found, the number kicked, and any errors.

Notes:

- The bot requires Kick Members permission.
- Kicks are throttled by one second to avoid rate limiting.
- Kicked users receive a direct message with the kick reason when their DMs are open.

Example replies:

```
✅ Pruned 5/5 unverified members.
```

```
❌ Prune failed: I need Kick Members permission.
```

```
No unverified members found who joined over 48 hours ago.
```
