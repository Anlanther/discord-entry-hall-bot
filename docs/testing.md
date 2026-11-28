# Testing

Services are unit tested with Vitest.
Tests live next to the code as `*.test.ts` and use light structural mocks for discord.js objects from `src/test/factories.ts`.

```sh
npm test          # run once
npm run test:watch  # watch mode
```

The suite covers the idempotency guard in `verification-service.ts`:

- An already-verified user is skipped.
- Two concurrent verifications of the same user produce exactly one pass.
- A lagging member role cache, matching discord.js behaviour, does not cause a second pass.

The prune service is also covered for candidate selection, empty results, and failure counting.

The `updateRoleCache` option in `createMockMember` controls whether role changes update the mock's role cache.
Set it to `false` to model discord.js's asynchronous cache update.
