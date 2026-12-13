/** Sends the browser on when a Better Auth response continues an OAuth flow. Returns whether it did. */
export function followOAuthRedirect(data: unknown): boolean {
  const url = (data as { url?: unknown } | null)?.url;
  if (typeof url !== "string" || !(data as { redirect?: unknown }).redirect) {
    return false;
  }
  window.location.href = url;
  return true;
}
