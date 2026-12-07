FROM oven/bun:1.4.5-slim AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN bun install --frozen-lockfile --filter web
COPY apps/web ./apps/web
# Rewrites in next.config.ts are baked in at build time.
ARG API_URL
ENV API_URL=$API_URL NEXT_TELEMETRY_DISABLED=1
WORKDIR /app/apps/web
RUN bun run build

# Next.js runs on Node, so the runtime image is Node, not Bun.
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/web/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/web/.next/static ./apps/web/.next/static
COPY --from=build --chown=node:node /app/apps/web/public ./apps/web/public
USER node
CMD ["node", "apps/web/server.js"]
