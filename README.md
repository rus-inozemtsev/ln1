# LN1

An open source alternative to [Linear](https://linear.app): an issue tracker built for the AI era.

Live at [app.ln1.one](https://app.ln1.one). API docs: [api.ln1.one/openapi](https://api.ln1.one/openapi).

## Secure by design

Every LN1 deployment has its own database, fully isolated from every other deployment. The database is a single [Turso](https://turso.tech) (SQLite-compatible) file inside the deployment, so there is no shared database server and no network connection to one. Your data never leaves your instance.

The file lives in a persistent Docker volume (`api-data`), so redeploys keep your data.

## Connect your AI agent

LN1 has an MCP server at `https://api.ln1.one/mcp`. Your agent can read workspaces, teams and issues, and create or update issues. You sign in to LN1 in the browser and approve access, so you never share your password with the agent.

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

Then tell me how to start the sign-in. A browser window opens on app.ln1.one, where I sign in and click Allow.
```

### ChatGPT

1. Open [chatgpt.com/plugins](https://chatgpt.com/plugins) on the web.
2. Select **+**, then **Add custom MCP server**.
3. Set **Name** to `LN1` and under **Connection** enter `https://api.ln1.one/mcp` as the **Server URL**.
4. Under **Authentication**, choose **OAuth**.
5. Review the risk warning, check **I understand and want to continue**, and click **Create as a plugin**.
6. Install and connect the plugin — sign in on `app.ln1.one` and click **Allow**.
7. In a chat, type `@` and select **LN1** to use its tools.

### Available MCP tools

Once connected, the agent gets these tools: `list_workspaces`, `get_workspace`, `list_issues`, `get_issue`, `create_issue`, `update_issue`, `list_statuses`, `list_comments`, `create_comment`.

## Development

Bun + Turborepo monorepo: `apps/api` (Elysia), `apps/app` (Next.js), `apps/website` (Next.js, ln1.one) and `apps/docs` (Fumadocs, docs.ln1.one).

```sh
bun install
bun run dev
```

No external database is needed: the API creates `apps/api/data/ln1.db` and applies migrations on first start.

## License

[MIT](LICENSE)
