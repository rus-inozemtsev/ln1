/**
 * The signed OAuth authorize request that Better Auth puts in the login and consent page URLs,
 * or null outside an OAuth flow. Send it back as `oauth_query` so the flow resumes.
 */
export function oauthQuery(): string | null {
  const search = window.location.search.slice(1);
  return new URLSearchParams(search).has("sig") ? search : null;
}
