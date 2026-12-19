import { status } from "elysia";

/** `value` trimmed; 422 when nothing is left. Undefined (a PATCH without it) stays undefined. */
export function requireTitle(value: string): string;
export function requireTitle(value: string | undefined): string | undefined;
export function requireTitle(value: string | undefined) {
  if (value === undefined) {
    return;
  }
  const title = value.trim();
  if (!title) {
    throw status(422, "Title is required");
  }
  return title;
}
