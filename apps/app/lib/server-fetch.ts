import { cookies } from "next/headers";

/**
 * Server-side GET of an API path as the signed-in user (forwards the request cookies).
 * Takes the client URL (`/api/...`) so the result can seed SWR `fallback` under the same key.
 * Returns `undefined` on any non-2xx, leaving the client to fetch and handle it (e.g. 401 → /signin).
 */
export async function serverFetch<T>(url: string): Promise<T | undefined> {
  const res = await fetch(`${process.env.API_URL}${url.replace(/^\/api/, "")}`, {
    headers: { cookie: (await cookies()).toString() },
    cache: "no-store",
  }).catch(() => undefined);
  return res?.ok ? ((await res.json()) as T) : undefined;
}
