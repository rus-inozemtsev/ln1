"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import useSWR, { type SWRConfiguration } from "swr";
import { ApiError } from "@/lib/api-error";
import { fetcher } from "@/lib/fetcher";

/** `useSWR` with the shared fetcher. Redirects to `/signin` when the API answers 401. */
export function useApi<T>(url: string | null, config?: SWRConfiguration<T, ApiError>) {
  const router = useRouter();
  const result = useSWR<T, ApiError>(url, fetcher<T>, config);
  const unauthorized = result.error?.status === 401;

  useEffect(() => {
    if (unauthorized) router.replace("/signin");
  }, [unauthorized, router]);

  return { ...result, notFound: result.error?.status === 404 };
}
