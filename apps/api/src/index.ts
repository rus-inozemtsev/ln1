import { Elysia } from "elysia";
import { openapi } from "@elysiajs/openapi";
import { cors } from "@elysiajs/cors";
import { auth } from "@/lib/auth";
import { authOpenAPI } from "@/lib/auth-openapi";
import { env } from "@/lib/env";
import { mcpRoutes } from "@/routes/mcp-routes";
import { telegramRoutes } from "@/routes/telegram-routes";
import { workspaceRoutes } from "@/routes/workspace-routes";

const app = new Elysia()
  .use(
    openapi({
      documentation: {
        info: { title: "LN1 Documentation", version: "1.0.0" },
        ...authOpenAPI,
      },
    })
  )
  .use(
    cors({
      origin: env.trustedOrigins,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization", "Mcp-Protocol-Version", "Mcp-Session-Id"],
      exposeHeaders: ["WWW-Authenticate", "Mcp-Session-Id"],
    })
  )
  .mount(auth.handler)
  .use(workspaceRoutes)
  .use(mcpRoutes)
  .use(telegramRoutes)
  .get("/", () => "Hello Elysia")
  .listen(env.port);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);
