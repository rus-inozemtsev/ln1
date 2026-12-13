"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

type Method = "POST" | "PUT" | "PATCH" | "DELETE";

/**
 * `send(method, url, body?)` for API changes: a JSON body (a `FormData` goes as is), null when the
 * network fails. On 401 it goes to `/signin` and never settles, so the caller stops where it is.
 */
export function useSend() {
  const router = useRouter();
  return useCallback(
    async (method: Method, url: string, body?: unknown) => {
      const json = body !== undefined && !(body instanceof FormData);
      const res = await fetch(url, {
        method,
        headers: json ? { "Content-Type": "application/json" } : undefined,
        body: json ? JSON.stringify(body) : (body as FormData | undefined),
      }).catch(() => null);
      if (res?.status === 401) {
        router.replace("/signin");
        return new Promise<never>(() => undefined);
      }
      return res;
    },
    [router]
  );
}
