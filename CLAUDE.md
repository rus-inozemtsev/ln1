# ln1

Bun + Turborepo monorepo: `apps/api` (Elysia), `apps/app` (Next.js), `apps/website` (Next.js, ln1.one), `apps/docs` (Fumadocs, docs.ln1.one).

- Deployed to Dokploy via `docker-compose.yml` on every push to `main`. Web: https://app.ln1.one, API: https://api.ln1.one, OpenAPI JSON: https://api.ln1.one/openapi/json.
- MCP server: https://api.ln1.one/mcp (`apps/api/src/routes/mcp-routes.ts`, official `@modelcontextprotocol/server` SDK). OAuth via Better Auth `mcp()` plugin, issuer https://app.ln1.one/api/auth, login `/signin`, consent `/consent` in `apps/app`. Tools call the REST routes in-process. Connect: `claude mcp add --transport http ln1 https://api.ln1.one/mcp`.
- Use Bun instead of Node. Exception: `apps/app` app code runs on Node, so no `Bun.*` APIs there.
- No relative imports, use `@/`. No `export *`, re-export by name.
- A file with one export is named after it in kebab-case; otherwise after its domain.
- Behavior-preserving refactors: `refactor` skill.
- Typos and translation in `.md`: `proofread` skill.
- Implementing from `docs/`: `implement` skill.
- Mermaid diagrams: `diagram` skill.
