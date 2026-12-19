"use client";

import useSWR from "swr";
import type { ApiError } from "@/lib/api-error";
import { fetcher } from "@/lib/fetcher";

/** The signed-in user, from better-auth (outside the Eden client); null when signed out. */
export type Session = {
  user: { id: string; name: string; email: string; image?: string | null };
} | null;

export function useSession() {
  return useSWR<Session, ApiError>("/api/auth/get-session", fetcher<Session>);
}
