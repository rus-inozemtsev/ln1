/** Where to go after signing in: the `?next=` path the proxy put in the URL, or `/`. Only same-site paths. */
export function nextPath(): string {
  const next = new URLSearchParams(window.location.search).get("next");
  // "//host" and "/\host" would leave the site.
  return next?.startsWith("/") &&
    !next.startsWith("//") &&
    !next.startsWith("/\\")
    ? next
    : "/";
}
