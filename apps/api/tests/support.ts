import { db } from "@/db";
import { user } from "@/db/tables";
import { internalUser } from "@/lib/internal-user";
import { one } from "@/lib/one";
import { api } from "@/modules";

// Run with `bun run test` in apps/api: it sets DATABASE_URL to a throwaway in-memory database.
if (process.env.DATABASE_URL !== "memory://") {
  throw new Error("Set DATABASE_URL=memory://");
}

/** A new user's id; emails are unique, since every test file shares the database. */
export async function createUser(name = "Me") {
  const now = new Date();
  const row = one(
    await db
      .insert(user)
      .values({
        id: Bun.randomUUIDv7(),
        name,
        email: `${Bun.randomUUIDv7()}@example.com`,
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      })
      .returning({ id: user.id })
  );
  return row.id;
}

interface Options {
  app?: { handle: (request: Request) => Promise<Response> };
  body?: unknown;
  headers?: Record<string, string>;
  /** Sent as this user; without one the request has no session. */
  userId?: string;
}

// Responses are checked by the expectations, so `json` stays as loose as `JSON.parse` gives it.
export async function call(
  method: string,
  path: string,
  { body, userId, headers = {}, app = api }: Options = {}
) {
  const request = new Request(`http://localhost${path}`, {
    method,
    headers: body
      ? { "content-type": "application/json", ...headers }
      : headers,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (userId) {
    internalUser.set(request, { id: userId });
  }
  const res = await app.handle(request);
  return {
    status: res.status,
    json:
      res.status === 204
        ? null
        : await res
            .text()
            .then(JSON.parse)
            .catch(() => null),
  };
}

/** A caller that sends every request as `userId`. */
export function as(userId: string) {
  return (method: string, path: string, body?: unknown) =>
    call(method, path, { body, userId });
}
