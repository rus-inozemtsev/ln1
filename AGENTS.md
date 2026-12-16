# Agent checks

A Husky pre-commit hook (`.husky/pre-commit`) runs the lint and format check and the tests; it blocks the commit if any fails. Types are not in the hook: run them yourself. Each must pass, and the check and types with no errors or warnings.

- **Lint and format:** `bun run check` from the repo root must pass; `bun run fix` formats and applies the safe fixes. [Ultracite](https://www.ultracite.ai) on Biome (`biome.jsonc`): it lints and formats every app and skips what `.gitignore` ignores. Fix warnings too, don't silence them.
- **Types:** `bunx tsc --noEmit -p .` inside each app you changed (`apps/app`, `apps/api`, `apps/bot`). Biome does not type-check.
- **Tests:** `bun run test` from the repo root runs every app's tests (Turborepo); `bun test <file>` inside an app runs one. API tests get a throwaway database from its `test` script. Test files (`*.test.ts`) are kept out of `apps/app`'s tsconfig, since it has no `bun:test` types.
- **E2E on production:** after a push touching `apps/app` or `apps/api`, wait for the Dokploy deploy, then run `bun run e2e` inside `apps/app`. Playwright (`apps/app/e2e/*.e2e.ts`) runs against https://ln1.one (`E2E_BASE_URL` overrides it) as the user set by `E2E_EMAIL` and `E2E_PASSWORD` in `apps/app/.env`. New UI flows get an e2e test there, and the test deletes what it creates.
