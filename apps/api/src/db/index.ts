import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/tursodatabase/database";
import { runMigrations } from "@/db/migrate";

// Local file database. In Docker, data/ is a named volume, so redeploys keep it.
const path = process.env.DB_FILE_NAME ?? "data/ln1.db";
mkdirSync(dirname(path), { recursive: true });

export const db = drizzle(path);

// SQLite leaves foreign keys (and ON DELETE CASCADE) off unless enabled per connection.
await db.run(sql`PRAGMA foreign_keys = ON`);

// Migrate on first import, before better-auth or routes touch the database.
await runMigrations(db);
