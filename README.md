# LN1

An open source alternative to [Linear](https://linear.app): an issue tracker built for the AI era.

Live at [ln1.one](https://ln1.one). API docs: [api.ln1.one/openapi](https://api.ln1.one/openapi).

## Connect your AI agent

LN1 has an MCP server at `https://api.ln1.one/mcp`. Your agent can read workspaces, teams and issues, and create or update issues. You sign in to LN1 in the browser and approve access, so you never share your password with the agent.

Paste this prompt into your agent (Claude Code, Cursor, Codex or any other MCP client):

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

Once connected, the agent gets these tools: `list_workspaces`, `get_workspace`, `list_issues`, `get_issue`, `create_issue`, `update_issue`, `list_statuses`.

## Development

Bun + Turborepo monorepo: `apps/api` (Elysia) and `apps/web` (Next.js).

```sh
bun install
bun run dev
```

## License

[MIT](LICENSE)
