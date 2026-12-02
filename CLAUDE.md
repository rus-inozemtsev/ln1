# ln1

Bun + Turborepo monorepo: `apps/elysia` (package `api`), `apps/nextjs` (package `web`).

## Prefer Bun over Node.js

Always use Bun instead of Node.js where possible:
- **Commands:** `bun` / `bun run` / `bunx` / `bun add` / `bun test`, never `node`, `npm`, `npx`, `yarn`, `pnpm`, `ts-node` or `tsx`.
- **Runtime code in `apps/elysia`** (and any script run with `bun`): prefer Bun APIs such as `Bun.file`, `Bun.write`, `Bun.sql`, `bun:sqlite`, `Bun.password`, `Bun.spawn`, `Bun.serve` and `Bun.Glob` over Node modules and npm packages that do the same job. Don't add `dotenv`, because Bun loads `.env` itself. In new code, choose the Bun API directly. In existing code, swaps that change behavior are logic changes.
- **Exception:** Next.js app code in `apps/nextjs` runs on the Node runtime, so don't use `Bun.*` APIs there. Use Bun only for its tooling.
- Fall back to Node only when Bun lacks the API or a tool requires Node. Say so when you do.

## Imports

Never use relative imports (`./x`, `../x`). Always use the `@/` alias: `@/*` maps to `apps/elysia/src/*` in elysia, and to the app root in nextjs (e.g. `@/lib/auth`, `@/db/schema/user`). This includes Drizzle schema files, since drizzle-kit resolves the alias too.

## Delegation rules

- **Installing packages, libraries, CLI tools or plugins** (bun packages, Elysia/Next.js/Tailwind plugins, Claude Code plugins): always use the `install` skill. Do not run `bun add` or edit plugin settings directly.
- **Behavior-preserving refactors** (renaming, moving functions/components to separate files, extracting identical helpers, splitting files, tidying imports, migrating Node.js code/tooling to Bun): always use the `refactor` skill. Logic changes are done in the main session.
- **Git operations** (commit, push, pull, branch, stash, merge, rebase, PR): always use the `git` skill. Never run git write commands directly. Read-only commands (`git status`, `git diff`, `git log`) are fine to run directly.
