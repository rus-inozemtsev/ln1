import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

const { API_URL } = process.env;
if (!API_URL) {
  throw new Error("API_URL is not set. Define it in apps/app/.env.");
}
const AUTH_PAGES = ["/signin", "/signup"];

async function hasSession(request: NextRequest) {
  const cookie = request.headers.get("cookie");
  if (!cookie) {
    return false;
  }
  // Forward the client IP so better-auth rate limiting doesn't fall back to a shared bucket.
  const headers: Record<string, string> = { cookie };
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    headers["x-forwarded-for"] = forwardedFor;
  }
  try {
    const res = await fetch(`${API_URL}/api/auth/get-session`, {
      headers,
      cache: "no-store",
    });
    if (!res.ok) {
      return false;
    }
    const data = await res.json();
    return Boolean(data?.session);
  } catch {
    return false;
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (pathname.startsWith("/api/")) {
    // Only logged here; next.config rewrites it to the API.
    console.log(
      `/api ${request.method} ${pathname} len=${request.headers.get("content-length") ?? "-"}`
    );
    return NextResponse.next();
  }
  if (
    pathname === "/landing" ||
    pathname === "/docs" ||
    pathname.startsWith("/docs/") ||
    pathname === "/blog" ||
    pathname.startsWith("/blog/")
  ) {
    return NextResponse.next();
  }
  const isAuthPage = AUTH_PAGES.includes(pathname);
  const signedIn = await hasSession(request);

  if (!signedIn && pathname === "/") {
    return NextResponse.rewrite(new URL("/landing", request.url));
  }

  if (!(signedIn || isAuthPage)) {
    // Remember the page so sign-in comes back to it.
    const url = new URL("/signin", request.url);
    url.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(url);
  }
  if (signedIn && isAuthPage) {
    return NextResponse.redirect(new URL("/", request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/:path*",
    "/((?!api|\\.well-known|_next/static|_next/image|favicon.ico|.*\\.[a-z0-9]+$).*)",
  ],
};
