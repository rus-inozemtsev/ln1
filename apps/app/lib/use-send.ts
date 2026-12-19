"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import type { Json } from "@/lib/api";

/** An Eden response with its data as it arrives over the wire; any other value as is. */
type Sent<R> = R extends { data: unknown }
  ? Omit<R, "data"> & { data: Json<R["data"]> }
  : R;

/**
 * `send(api.<route>.post(body))` for API changes: the Eden response (or a `fetch` one), null when the
 * network fails. On 401 it goes to `/signin` and never settles, so the caller stops where it is.
 */
export function useSend() {
  const router = useRouter();
  return useCallback(
    async <R extends { status: number }>(call: Promise<R>) => {
      const res = await call.catch(() => null);
      if (res?.status === 401) {
        router.replace("/signin");
        return new Promise<never>(() => undefined);
      }
      return res as Sent<R> | null;
    },
    [router]
  );
}
