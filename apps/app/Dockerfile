FROM oven/bun:1.4.5-slim AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/package.json
COPY apps/app/package.json apps/app/package.json
COPY apps/bot/package.json apps/bot/package.json
RUN --mount=type=cache,target=/root/.bun/install/cache bun install --frozen-lockfile --filter app --filter api
COPY apps/app ./apps/app
# The app type-checks against the API's routes (Eden Treaty), so `next build` needs its sources.
COPY apps/api ./apps/api
# Rewrites in next.config.ts are baked in at build time.
ARG API_URL
ENV API_URL=$API_URL NEXT_TELEMETRY_DISABLED=1
# fumadocs-mdx/macro fails to resolve content under the Bun runtime, so `next build` must run on Node.
COPY --from=node:24-slim /usr/local/bin/node /usr/local/bin/node
WORKDIR /app/apps/app
RUN --mount=type=cache,target=/app/apps/app/.next/cache bun run build

# Next.js runs on Node, so the runtime image is Node, not Bun.
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/app/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/app/.next/static ./apps/app/.next/static
COPY --from=build --chown=node:node /app/apps/app/public ./apps/app/public
USER node
CMD ["node", "apps/app/server.js"]
