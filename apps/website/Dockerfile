FROM oven/bun:1.4.5-slim AS build
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/package.json
COPY apps/app/package.json apps/app/package.json
COPY apps/bot/package.json apps/bot/package.json
COPY apps/docs/package.json apps/docs/package.json
COPY apps/website/package.json apps/website/package.json
RUN bun install --frozen-lockfile --filter website
COPY apps/website ./apps/website
ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app/apps/website
RUN bun run build

# Next.js runs on Node, so the runtime image is Node, not Bun.
FROM node:24-slim
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/apps/website/.next/standalone ./
COPY --from=build --chown=node:node /app/apps/website/.next/static ./apps/website/.next/static
COPY --from=build --chown=node:node /app/apps/website/public ./apps/website/public
USER node
CMD ["node", "apps/website/server.js"]
