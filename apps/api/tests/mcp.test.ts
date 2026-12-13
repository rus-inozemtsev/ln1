import { expect, test } from "bun:test";
import { mcpController } from "@/modules/mcp";
import { call } from "@tests/support";

test("MCP needs an OAuth access token", async () => {
  const res = await call("POST", "/mcp", { body: {}, app: mcpController });
  expect(res.status).toBe(401);
});
