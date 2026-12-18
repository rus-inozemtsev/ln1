# MCP

- MCP server: https://api.ln1.one/mcp
  - Code: `apps/api/src/modules/mcp`, official `@modelcontextprotocol/server` SDK.
  - OAuth via Better Auth `mcp()` plugin:
    - issuer https://ln1.one/api/auth
    - login `/signin` in `apps/app`
    - consent `/consent` in `apps/app`
  - Tools call the REST routes in-process.
  - Connect: `claude mcp add --transport http ln1 https://api.ln1.one/mcp`.
