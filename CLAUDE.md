# ln1

Bun + Turborepo monorepo: `apps/api` (Elysia), `apps/web` (Next.js).

- Deployed to Dokploy via `docker-compose.yml` on every push to `main`. Web: https://app.ln1.one, API: https://api.ln1.one, OpenAPI JSON: https://api.ln1.one/openapi/json.
- MCP server: https://api.ln1.one/mcp (`apps/api/src/routes/mcp-routes.ts`, official `@modelcontextprotocol/server` SDK). OAuth via Better Auth `mcp()` plugin, issuer https://app.ln1.one/api/auth, login `/signin`, consent `/consent` in `apps/web`. Tools call the REST routes in-process. Connect: `claude mcp add --transport http ln1 https://api.ln1.one/mcp`.
- Use Bun instead of Node. Exception: `apps/web` app code runs on Node, so no `Bun.*` APIs there.
- No relative imports, use `@/`. No `export *`, re-export by name.
- A file with one export is named after it in kebab-case; otherwise after its domain.
- Installing packages or plugins: `install` skill.
- Behavior-preserving refactors: `refactor` skill.
- Typos and translation in `.md`: `proofread` skill.
- Implementing from `docs/`: `implement` skill.
- Mermaid diagrams: `diagram` skill.
- Git write operations: `git` skill.
