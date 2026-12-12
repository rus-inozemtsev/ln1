FROM oven/bun:1.4.5-slim AS deps
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/package.json
COPY apps/app/package.json apps/app/package.json
COPY apps/bot/package.json apps/bot/package.json
COPY apps/docs/package.json apps/docs/package.json
COPY apps/website/package.json apps/website/package.json
RUN bun install --frozen-lockfile --production --filter bot

FROM oven/bun:1.4.5-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/bot/node_modules ./apps/bot/node_modules
COPY apps/bot ./apps/bot
WORKDIR /app/apps/bot
USER bun
CMD ["bun", "run", "src/index.ts"]
