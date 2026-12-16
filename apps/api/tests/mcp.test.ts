import { expect, test } from "bun:test";
import { call } from "@tests/support";
import { auth } from "@/lib/auth";
import { mcpController } from "@/modules/mcp";

test("MCP needs an OAuth access token", async () => {
  const res = await call("POST", "/mcp", { body: {}, app: mcpController });
  expect(res.status).toBe(401);
});

test("MCP clients register themselves via DCR", async () => {
  const res = await auth.handler(
    new Request("http://localhost/api/auth/oauth2/register", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        client_name: "test",
        redirect_uris: ["http://localhost:33418/callback"],
        grant_types: ["authorization_code", "refresh_token"],
        response_types: ["code"],
        token_endpoint_auth_method: "none",
      }),
    })
  );
  expect(res.status).toBe(201);
  expect(await res.json()).toMatchObject({
    redirect_uris: ["http://localhost:33418/callback"],
  });
});
