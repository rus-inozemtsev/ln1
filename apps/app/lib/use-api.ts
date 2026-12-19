"use client";

import type { Treaty } from "@elysia/eden";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { SWRConfiguration } from "swr";
import useSWR from "swr";
import type { Json } from "@/lib/api";
import { ApiError } from "@/lib/api-error";

// `never` options: any route's `get` fits, whatever options it takes.
interface Route {
  "~path": string;
  get: (
    options: never
  ) => Promise<Treaty.TreatyResponse<Record<number, unknown>>>;
}

/** The data a route's `get` answers with, as it arrives over the wire. */
export type ApiData<R extends Route> = Json<
  NonNullable<Awaited<ReturnType<R["get"]>>["data"]>
>;

/** The SWR key of a route's `get`: its URL (`/api/...`, query included), so `mutate(apiKey(route))` reaches it. */
export function apiKey<R extends Route>(
  route: R,
  options?: Parameters<R["get"]>[0]
) {
  const { query } = (options ?? {}) as { query?: Record<string, string> };
  return `/api${route["~path"]}${query ? `?${new URLSearchParams(query)}` : ""}`;
}

/** A route's `get` data; throws `ApiError` on non-2xx, as SWR expects of a fetcher. */
export async function fetchApi<R extends Route>(
  route: R,
  options?: Parameters<R["get"]>[0]
) {
  const res = await route.get(options as never);
  if (res.error) {
    const { value } = res.error;
    throw new ApiError(
      res.status,
      typeof value === "string" ? value : JSON.stringify(value)
    );
  }
  return res.data as ApiData<R>;
}

/**
 * `useSWR` over an Eden route's `get`, keyed by `apiKey`. Redirects to `/signin` when the API answers
 * 401; null `route` fetches nothing.
 */
export function useApi<R extends Route>(
  route: R | null,
  options?: Parameters<R["get"]>[0],
  config?: SWRConfiguration<ApiData<R>, ApiError>
) {
  const router = useRouter();
  const result = useSWR<ApiData<R>, ApiError>(
    route && apiKey(route, options),
    () => fetchApi(route as R, options),
    config
  );
  const unauthorized = result.error?.status === 401;

  useEffect(() => {
    if (unauthorized) {
      router.replace("/signin");
    }
  }, [unauthorized, router]);

  return { ...result, notFound: result.error?.status === 404 };
}
