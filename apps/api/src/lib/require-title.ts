import { status } from "elysia";

/** `value` trimmed; 422 when nothing is left. */
export function requireTitle(value: string) {
  const title = value.trim();
  if (!title) {
    throw status(422, "Title is required");
  }
  return title;
}
