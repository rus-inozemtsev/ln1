import { cors } from "@elysiajs/cors";
import { openapi } from "@elysiajs/openapi";
import { Elysia } from "elysia";
import { auth } from "@/lib/auth";
import { authOpenAPI } from "@/lib/auth-openapi";
import { env } from "@/lib/env";
import { api } from "@/modules";
import { JobService } from "@/modules/job/service";
import { mcpController } from "@/modules/mcp";
import { telegramBotController } from "@/modules/telegram";

// Request start times, for the duration in the response log line.
const started = new WeakMap<Request, number>();

const app = new Elysia()
  .onRequest(({ request }) => {
    started.set(request, performance.now());
    const { pathname } = new URL(request.url);
    console.log(
      `→ ${request.method} ${pathname} len=${request.headers.get("content-length") ?? "-"}`
    );
  })
  .onAfterResponse({ as: "global" }, ({ request, set }) => {
    const ms = Math.round(performance.now() - (started.get(request) ?? 0));
    const { pathname } = new URL(request.url);
    console.log(`← ${set.status} ${request.method} ${pathname} ${ms}ms`);
  })
  .onError({ as: "global" }, ({ request, code, error }) => {
    const { pathname } = new URL(request.url);
    console.error(`✗ ${request.method} ${pathname} ${code}`, error);
  })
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

// Due jobs are picked up within this interval.
setInterval(() => {
  JobService.runDue().catch((err: unknown) =>
    console.error("jobs failed", err)
  );
}, 60_000);
