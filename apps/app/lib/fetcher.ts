import { ApiError } from "@/lib/api-error";

/** SWR fetcher for the API (same origin via the `/api` rewrite). Throws `ApiError` on non-2xx. */
export async function fetcher<T>(url: string): Promise<T> {
  const res = await fetch(url, { credentials: "same-origin" });
  if (!res.ok) {
    throw new ApiError(
      res.status,
      (await res.text().catch(() => "")) || res.statusText
    );
  }
  return res.json() as Promise<T>;
}
