import type { BunSQLDatabase } from "drizzle-orm/bun-sql/postgres";
import { importSqlite } from "@/db/import-sqlite";
import { runMigrations } from "@/db/migrate";

// Postgres when DATABASE_URL is a postgres:// URL (production); otherwise an in-process
// PGlite at that path, `data/pglite` by default or `memory://` in tests, so no server is needed.
const url = process.env.DATABASE_URL || "data/pglite";

async function connect() {
  if (/^postgres(ql)?:\/\//.test(url)) {
    const { drizzle } = await import("drizzle-orm/bun-sql/postgres");
    const { migrate } = await import("drizzle-orm/bun-sql/postgres/migrator");
    const db = drizzle(url);
    return { db, migrate: (folder: string) => migrate(db, { migrationsFolder: folder }) };
  }
  // PGlite is a dev dependency: imported only here, so the production image needs none.
  const { drizzle } = await import("drizzle-orm/pglite");
  const { migrate } = await import("drizzle-orm/pglite/migrator");
  const db = drizzle(url);
  return { db, migrate: (folder: string) => migrate(db, { migrationsFolder: folder }) };
}

const conn = await connect();

// Both drivers share PgAsyncDatabase; typed as one so callers see a single API.
export const db = conn.db as unknown as BunSQLDatabase;

// Migrate on first import, before better-auth or routes touch the database.
await runMigrations(conn.migrate);
// Tests start empty; anywhere else, carry over a former SQLite file once.
if (url !== "memory://") await importSqlite(db);
