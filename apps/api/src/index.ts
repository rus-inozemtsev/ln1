import { Elysia } from "elysia";
import { openapi } from "@elysiajs/openapi";
import { cors } from "@elysiajs/cors";
import { runMigrations } from "@/db/migrate";
import { auth } from "@/lib/auth";
import { env } from "@/lib/env";
import { workspaceRoutes } from "@/routes/workspace-routes";

await runMigrations();

const app = new Elysia()
  .use(openapi())
  .use(
    cors({
      origin: env.trustedOrigins,
      methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
      credentials: true,
      allowedHeaders: ["Content-Type", "Authorization"],
    })
  )
  .mount(auth.handler)
  .use(workspaceRoutes)
  .get("/", () => "Hello Elysia")
  .listen(env.port);

console.log(
  `🦊 Elysia is running at ${app.server?.hostname}:${app.server?.port}`
);
