FROM oven/bun:1.4.5-slim AS deps
WORKDIR /app
COPY package.json bun.lock ./
COPY apps/api/package.json apps/api/package.json
COPY apps/app/package.json apps/app/package.json
COPY apps/bot/package.json apps/bot/package.json
COPY apps/docs/package.json apps/docs/package.json
COPY apps/website/package.json apps/website/package.json
RUN bun install --frozen-lockfile --production --filter api

FROM oven/bun:1.4.5-slim
WORKDIR /app
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/apps/api/node_modules ./apps/api/node_modules
COPY apps/api ./apps/api
WORKDIR /app/apps/api
RUN mkdir -p data && chown bun:bun data
USER bun
CMD ["bun", "run", "src/index.ts"]
