import { treaty } from "@elysia/eden";
import type { Api } from "@/modules";

/**
 * Typed client for the API routes (same origin via the `/api` rewrite). `parseDate` is off: Eden would
 * turn any date-like string into a `Date`, a document titled "2026-12-19" included; see `Json`.
 */
export const api = treaty<Api>("/api", { keepDomain: true, parseDate: false });

/** A response type as it arrives over the wire: the `Date`s the server returns are ISO strings. */
export type Json<T> = T extends Date
  ? string
  : T extends readonly (infer U)[]
    ? Json<U>[]
    : T extends object
      ? { [K in keyof T]: Json<T[K]> }
      : T;
