import { headers } from "next/headers";

/**
 * Server-side GET of an API path as the signed-in user (forwards the raw cookie header).
 * Takes the client URL (`/api/...`, mapped like the rewrites in next.config.ts) so the result
 * can seed SWR `fallback` under the same key.
 * Returns `undefined` on any non-2xx, leaving the client to fetch and handle it (e.g. 401 → /signin).
 */
export async function serverFetch<T>(url: string): Promise<T | undefined> {
  const path = url.startsWith("/api/auth/") ? url : url.replace(/^\/api/, "");
  const res = await fetch(`${process.env.API_URL}${path}`, {
    headers: { cookie: (await headers()).get("cookie") ?? "" },
    cache: "no-store",
  }).catch(() => undefined);
  if (!res?.ok) {
    console.error(`serverFetch ${url}: ${res?.status ?? "network error"}`);
    return undefined;
  }
  return (await res.json()) as T;
}
