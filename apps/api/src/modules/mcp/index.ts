import { requireMcpAuth } from "@better-auth/mcp";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { Elysia } from "elysia";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { McpService } from "@/modules/mcp/service";

const handler = requireMcpAuth(
  auth,
  (request, claims) => {
    const userId = claims.sub;
    if (!userId) {
      return new Response("Token has no subject", { status: 403 });
    }
    return createMcpHandler(() => McpService.createServer(userId)).fetch(
      request
    );
  },
  { resource: env.mcpUrl }
);

/** MCP endpoint over Streamable HTTP, authorized by OAuth access tokens from Better Auth. */
export const mcpController = new Elysia().all(
  "/mcp",
  ({ request }) => handler(request),
  {
    parse: "none",
  }
);
