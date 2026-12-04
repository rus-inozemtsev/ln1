# ln1

Bun + Turborepo monorepo: `apps/api` (package `api`), `apps/web` (package `web`).

## Prefer Bun over Node.js

Always use Bun instead of Node.js where possible:
- **Commands:** `bun` / `bun run` / `bunx` / `bun add` / `bun test`, never `node`, `npm`, `npx`, `yarn`, `pnpm`, `ts-node` or `tsx`.
- **Runtime code in `apps/api`** (and any script run with `bun`): prefer Bun APIs such as `Bun.file`, `Bun.write`, `Bun.sql`, `bun:sqlite`, `Bun.password`, `Bun.spawn`, `Bun.serve` and `Bun.Glob` over Node modules and npm packages that do the same job. Don't add `dotenv`, because Bun loads `.env` itself. In new code, choose the Bun API directly. In existing code, swaps that change behavior are logic changes.
- **Exception:** Next.js app code in `apps/web` runs on the Node runtime, so don't use `Bun.*` APIs there. Use Bun only for its tooling.
- Fall back to Node only when Bun lacks the API or a tool requires Node. Say so when you do.

## Imports

Never use relative imports (`./x`, `../x`). Always use the `@/` alias: `@/*` maps to `apps/api/src/*` in `apps/api`, and to the app root in `apps/web` (e.g. `@/lib/auth`, `@/db/schema/user`). This includes Drizzle schema files, since drizzle-kit resolves the alias too.

Never use `export * from "..."`, because it hurts tree shaking. Re-export by name instead: `export { user } from "@/db/schema/user";`.

## File naming

A file that exists for a single export is named after that export in kebab-case: `initializeUser` → `initialize-user.ts`, `AuthForm` → `auth-form.tsx`. A file with many related functions is named after its domain (e.g. `users.ts`).

## Delegation rules

- **Installing packages, libraries, CLI tools or plugins** (bun packages, Elysia/Next.js/Tailwind plugins, Claude Code plugins): always use the `install` skill. Do not run `bun add` or edit plugin settings directly.
- **Behavior-preserving refactors** (renaming, moving functions/components to separate files, extracting identical helpers, splitting files, tidying imports, migrating Node.js code/tooling to Bun): always use the `refactor` skill. Logic changes are done in the main session.
- **Minor edits to `.md` files** (typos, spelling, grammar, punctuation, broken Markdown) and **translating non-English text in `.md` files to English**: always use the `proofread` skill. Content rewrites and restructuring are done in the main session.
- **Implementing functionality described in existing docs or diagrams** (`docs/*.md`, Mermaid ER/sequence/flow/state diagrams): always use the `implement` skill. Sonnet tries first, and any issue goes strictly to opus.
- **Mermaid diagrams** (ER diagrams, flowcharts, sequence/state diagrams, architecture graphs in `.md` files): always use the `diagram` skill.
- **Git operations** (commit, push, pull, branch, stash, merge, rebase, PR): always use the `git` skill. Never run git write commands directly. Read-only commands (`git status`, `git diff`, `git log`) are fine to run directly.
