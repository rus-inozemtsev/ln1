import { existsSync, readdirSync } from "node:fs";
import { migrate } from "drizzle-orm/tursodatabase/migrator";
import type { TursoDatabaseDatabase } from "drizzle-orm/tursodatabase/driver-core";

const migrationsFolder = "drizzle";

export async function runMigrations(db: TursoDatabaseDatabase) {
  const hasMigrations =
    existsSync(migrationsFolder) &&
    readdirSync(migrationsFolder, { withFileTypes: true }).some((e) => e.isDirectory());
  if (!hasMigrations) {
    console.log("No migrations found, skipping");
    return;
  }
  try {
    await migrate(db, { migrationsFolder });
    console.log("Database migrations applied");
  } catch (err) {
    // Log only the message, never connection details.
    console.error(
      "Database migration failed:",
      err instanceof Error ? err.message : "unknown error",
      err instanceof Error && err.cause instanceof Error ? `(cause: ${err.cause.message})` : "",
    );
    process.exit(1);
  }
}
