# LN1

An open source alternative to [Linear](https://linear.app): an issue tracker built for the AI era.

Live at [ln1.one](https://ln1.one). API docs: [api.ln1.one/openapi](https://api.ln1.one/openapi).

## Secure by design

Every LN1 deployment has its own database, fully isolated from every other deployment. The database is a [PostgreSQL](https://www.postgresql.org) container inside the deployment, reachable only from the API, so there is no shared database server. Your data never leaves your instance.

Its data lives in a persistent Docker volume (`postgres-data`), so redeploys keep your data.

## Connect your AI agent

LN1 has an MCP server at `https://api.ln1.one/mcp`. Your agent can read organizations, teams and issues, and create or update issues. You sign in to LN1 in the browser and approve access, so you never share your password with the agent.

### Claude Code, Cursor, Codex and other MCP clients

Paste this prompt into your agent:

```text
Add the LN1 MCP server to my MCP client configuration.

- Name: ln1
- Transport: Streamable HTTP
- URL: https://api.ln1.one/mcp
- Auth: OAuth. The server answers 401 with discovery metadata, so the client handles sign-in itself. Don't ask me for a token or password.

For Claude Code, run: claude mcp add --transport http ln1 https://api.ln1.one/mcp
For other clients, add the server to their MCP config file.

Then tell me how to start the sign-in. A browser window opens on ln1.one, where I sign in and click Allow.
```

### ChatGPT

1. Open [chatgpt.com/plugins](https://chatgpt.com/plugins) on the web.
2. Select **+**, then **Add custom MCP server**.
3. Set **Name** to `LN1` and under **Connection** enter `https://api.ln1.one/mcp` as the **Server URL**.
4. Under **Authentication**, choose **OAuth**.
5. Review the risk warning, check **I understand and want to continue**, and click **Create as a plugin**.
6. Install and connect the plugin — sign in on `ln1.one` and click **Allow**.
7. In a chat, type `@` and select **LN1** to use its tools.

### Available MCP tools

Once connected, the agent gets these tools: `list_organizations`, `get_organization`, `list_issues`, `get_issue`, `create_issue`, `update_issue`, `list_statuses`, `list_comments`, `create_comment`.

## Development

Bun + Turborepo monorepo: `apps/api` (Elysia), `apps/app` (Next.js, with Fumadocs user docs at `/docs`) and `apps/bot` (Telegram bot).

```sh
bun install
bun run dev
```

No database server is needed for development: without `DATABASE_URL` the API runs an embedded Postgres ([PGlite](https://pglite.dev)) in `apps/api/data/pglite` and applies migrations on first start. Set `DATABASE_URL=postgres://…` to use a real one.

## License

[MIT](LICENSE)
