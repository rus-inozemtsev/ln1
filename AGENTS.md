# Agent checks

A Husky pre-commit hook (`.husky/pre-commit`) runs the lint and format check and the tests; it blocks the commit if any fails. Types are not in the hook: run them yourself. Each must pass, and the check and types with no errors or warnings.

- **Lint and format:** `bun run check` from the repo root must pass; `bun run fix` formats and applies the safe fixes. [Ultracite](https://www.ultracite.ai) on Biome (`biome.jsonc`): it lints and formats every app and skips what `.gitignore` ignores. Fix warnings too, don't silence them.
- **Types:** `bunx tsc --noEmit -p .` inside each app you changed (`apps/app`, `apps/api`, `apps/bot`). Biome does not type-check.
- **Tests:** `bun run test` from the repo root runs every app's tests (Turborepo); `bun test <file>` inside an app runs one. API tests get a throwaway database from its `test` script. Test files (`*.test.ts`) are kept out of `apps/app`'s tsconfig, since it has no `bun:test` types.
