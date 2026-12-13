# Agent checks

A Husky pre-commit hook (`.husky/pre-commit`) runs lint, the format check and the tests; it blocks the commit if any fails. Types are not in the hook: run them yourself. Each must pass, and lint and types with no output.

- **Lint:** `bun run lint` from the repo root. Oxlint with its default rules, no config file; it lints every app and skips what `.gitignore` ignores. `bun run lint:fix` applies the safe autofixes (unused imports and the like). Fix warnings too, don't silence them.
- **Format:** `bun run format` from the repo root writes; `bun run format:check` must pass. Oxfmt (Prettier-compatible) with its defaults (`.oxfmtrc.json` is empty); it skips what `.gitignore` ignores.
- **Types:** `bunx tsc --noEmit -p .` inside each app you changed (`apps/app`, `apps/api`, `apps/bot`). Oxlint does not type-check.
- **Tests:** `bun run test` from the repo root runs every app's tests (Turborepo); `bun test <file>` inside an app runs one. API tests get a throwaway database from its `test` script. Test files (`*.test.ts`) are kept out of `apps/app`'s tsconfig, since it has no `bun:test` types.
