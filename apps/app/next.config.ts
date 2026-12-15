import { createMDX } from "fumadocs-mdx/next";
import type { NextConfig } from "next";

const apiUrl = process.env.API_URL;
if (!apiUrl) {
  throw new Error("API_URL is not set. Define it in apps/app/.env.");
}

const nextConfig: NextConfig = {
  output: "standalone",
  allowedDevOrigins: (process.env.ALLOWED_DEV_ORIGINS ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean),
  experimental: {
    // With `proxy.ts` present Next cuts every request body at 10 MB by default, /api uploads included.
    proxyClientMaxBodySize: "100mb",
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  async redirects() {
    return [
      {
        // The app moved from app.ln1.one to ln1.one; old links keep working.
        source: "/:path*",
        has: [{ type: "host", value: "app.ln1.one" }],
        destination: "https://ln1.one/:path*",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    return [
      {
        // OAuth discovery for MCP clients: the issuer is this origin's /api/auth.
        source: "/.well-known/:path*",
        destination: `${apiUrl}/.well-known/:path*`,
      },
      {
        source: "/api/auth/:path*",
        destination: `${apiUrl}/api/auth/:path*`,
      },
      {
        source: "/api/:path*",
        destination: `${apiUrl}/:path*`,
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default createMDX()(nextConfig);
