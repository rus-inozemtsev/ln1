"use client";

import useSWR from "swr";
import type { Json } from "@/lib/api";
import type { ApiError } from "@/lib/api-error";
import type { auth } from "@/lib/auth";
import { fetcher } from "@/lib/fetcher";

/** The signed-in user and session, as better-auth's get-session answers; null when signed out. */
export type Session = Json<typeof auth.$Infer.Session> | null;

/** better-auth routes are outside the Eden client, so this one uses the plain fetcher. */
export function useSession() {
  return useSWR<Session, ApiError>("/api/auth/get-session", fetcher<Session>);
}
