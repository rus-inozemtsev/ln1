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

/**
 * `useSWR` over an Eden route's `get`, keyed by its URL (`/api/...`, query included), so `mutate(url)`
 * reaches it. Redirects to `/signin` when the API answers 401; null `route` fetches nothing.
 */
export function useApi<R extends Route>(
  route: R | null,
  options?: Parameters<R["get"]>[0],
  config?: SWRConfiguration<ApiData<R>, ApiError>
) {
  const router = useRouter();
  const { query: params } = (options ?? {}) as {
    query?: Record<string, string>;
  };
  const query = params ? `?${new URLSearchParams(params)}` : "";
  const result = useSWR<ApiData<R>, ApiError>(
    route && `/api${route["~path"]}${query}`,
    async () => {
      const res = await (route as R).get(options as never);
      if (res.error) {
        const { value } = res.error;
        throw new ApiError(
          res.status,
          typeof value === "string" ? value : JSON.stringify(value)
        );
      }
      return res.data as ApiData<R>;
    },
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
