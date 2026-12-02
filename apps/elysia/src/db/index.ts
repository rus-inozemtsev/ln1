import { drizzle } from "drizzle-orm/bun-sql";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Define it in apps/elysia/.env.");
  process.exit(1);
}

export const db = drizzle(url);
