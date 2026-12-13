import { cors } from "@elysiajs/cors";
import { openapi } from "@elysiajs/openapi";
import { Elysia } from "elysia";
import { auth } from "@/lib/auth";
import { authOpenAPI } from "@/lib/auth-openapi";
import { env } from "@/lib/env";
import { api } from "@/modules";
import { mcpController } from "@/modules/mcp";
import { telegramBotController } from "@/modules/telegram";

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
      allowedHeaders: [
        "Content-Type",
        "Authorization",
        "Mcp-Protocol-Version",
        "Mcp-Session-Id",
      ],
      exposeHeaders: ["WWW-Authenticate", "Mcp-Session-Id"],
    })
  )
  .mount(auth.handler)
  .use(api)
  .use(mcpController)
  .use(telegramBotController)
  .get("/", () => "Hello Elysia")
  .listen(env.port);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);
