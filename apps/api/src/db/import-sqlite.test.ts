import { Database } from "bun:sqlite";
import { expect, test } from "bun:test";
import { existsSync } from "node:fs";
import { getTableColumns, getTableName } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import type { BunSQLDatabase } from "drizzle-orm/bun-sql/postgres";
import { importSqlite } from "@/db/import-sqlite";
import { folder, user, workspace } from "@/db/tables";

test("copies a SQLite file into Postgres, converting dates and booleans, once", async () => {
  const path = `${process.env.TMPDIR ?? "/tmp"}/ln1-import-${Bun.randomUUIDv7()}.db`;
  const sqlite = new Database(path);
  for (const t of [user, workspace, folder]) {
    const cols = Object.values(getTableColumns(t)).map((c) => `"${c.name}"`);
    sqlite.run(`CREATE TABLE "${getTableName(t)}" (${cols.join(", ")})`);
  }
  sqlite.run(
    `INSERT INTO user (id, name, email, email_verified, created_at, updated_at) VALUES ('u', 'U', 'u@x', 1, 1700000000000, 1700000000000)`,
  );
  sqlite.run(
    `INSERT INTO workspace (id, title, user_id, created_at, updated_at) VALUES ('w', 'W', 'u', 1, 1)`,
  );
  // The child comes first, as SQLite may return it.
  sqlite.run(
    `INSERT INTO folder (id, title, parent_id, user_id, created_at, updated_at) VALUES ('child', 'C', 'root', 'u', 1, 1), ('root', 'R', NULL, 'u', 1, 1)`,
  );
  sqlite.close();

  const pg = drizzle("memory://");
  await migrate(pg, { migrationsFolder: "drizzle" });
  const db = pg as unknown as BunSQLDatabase;
  await importSqlite(db, path);

  const [u] = await db.select().from(user);
  expect(u!.emailVerified).toBe(true);
  expect(u!.createdAt).toEqual(new Date(1700000000000));
  expect((await db.select().from(folder)).map((f) => f.id).sort()).toEqual(["child", "root"]);
  expect(existsSync(path)).toBe(false);
  expect(existsSync(`${path}.imported`)).toBe(true);
});
