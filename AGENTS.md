# Agent checks

Run these before every commit; both must pass with no output.

- **Lint:** `bun run lint` from the repo root. Oxlint with its default rules, no config file; it lints every app and skips what `.gitignore` ignores. `bun run lint:fix` applies the safe autofixes (unused imports and the like). Fix warnings too, don't silence them.
- **Types:** `bunx tsc --noEmit -p .` inside each app you changed (`apps/app`, `apps/api`, `apps/bot`). Oxlint does not type-check.
- **Tests:** `bun test <file>` inside the app. Test files (`*.test.ts`) are kept out of `apps/app`'s tsconfig, since it has no `bun:test` types.
