FROM oven/bun:1.4.5-slim AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/package.json
COPY apps/app/package.json apps/app/package.json
COPY apps/bot/package.json apps/bot/package.json
COPY apps/docs/package.json apps/docs/package.json
COPY apps/website/package.json apps/website/package.json
RUN bun install --frozen-lockfile --filter app
COPY apps/app ./apps/app
# Rewrites in next.config.ts are baked in at build time.
ARG API_URL
ENV API_URL=$API_URL NEXT_TELEMETRY_DISABLED=1
WORKDIR /app/apps/app
RUN bun run build

# Next.js runs on Node, so the runtime image is Node, not Bun.
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/app/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/app/.next/static ./apps/app/.next/static
COPY --from=build --chown=node:node /app/apps/app/public ./apps/app/public
USER node
CMD ["node", "apps/app/server.js"]
