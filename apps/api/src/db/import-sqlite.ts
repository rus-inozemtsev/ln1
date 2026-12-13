import { Database } from "bun:sqlite";
import { existsSync, renameSync } from "node:fs";
import { getTableColumns, getTableName } from "drizzle-orm";
import type { PgTable } from "drizzle-orm/pg-core";
import type { BunSQLDatabase } from "drizzle-orm/bun-sql/postgres";
import {
  account,
  comment,
  document,
  folder,
  issue,
  jwks,
  notification,
  oauthAccessToken,
  oauthClient,
  oauthClientAssertion,
  oauthClientResource,
  oauthConsent,
  oauthRefreshToken,
  oauthResource,
  project,
  projectTeam,
  session,
  status,
  team,
  telegramChat,
  user,
  verification,
  workspace,
  workspaceMembership,
} from "@/db/tables";

// Parents before children, so foreign keys hold on every insert.
const tables: PgTable[] = [
  user,
  session,
  account,
  verification,
  workspace,
  workspaceMembership,
  team,
  status,
  project,
  projectTeam,
  issue,
  comment,
  folder,
  document,
  jwks,
  oauthClient,
  oauthResource,
  oauthClientResource,
  oauthRefreshToken,
  oauthAccessToken,
  oauthConsent,
  oauthClientAssertion,
  telegramChat,
  notification,
];

/**
 * One-off move from the former SQLite (Turso) file: copies every row into an empty Postgres,
 * in one transaction, then renames the file so it runs once.
 * shortcut: remove once every deployment has started on Postgres.
 */
export async function importSqlite(
  db: BunSQLDatabase,
  path = process.env.SQLITE_IMPORT_FILE ?? "data/ln1.db",
) {
  if (!existsSync(path)) return;
  if ((await db.select({ id: user.id }).from(user).limit(1)).length) {
    console.error(`Not importing ${path}: the database already has users`);
    return;
  }
  const sqlite = new Database(path, { readonly: true });
  const present = new Set(
    sqlite
      .query<{ name: string }, []>("SELECT name FROM sqlite_master WHERE type = 'table'")
      .all()
      .map((r) => r.name),
  );
  const counts: string[] = [];
  await db.transaction(async (tx) => {
    for (const table of tables) {
      const name = getTableName(table);
      if (!present.has(name)) continue;
      let rows = sqlite
        .query<Record<string, unknown>, []>(`SELECT * FROM "${name}"`)
        .all()
        .map((raw) => {
          const row: Record<string, unknown> = {};
          for (const [key, col] of Object.entries(getTableColumns(table))) {
            const v = raw[col.name];
            if (v === undefined) continue;
            // SQLite kept timestamps as epoch ms and booleans as 0/1.
            row[key] =
              v === null
                ? null
                : col.columnType === "PgTimestamp"
                  ? new Date(Number(v))
                  : col.columnType === "PgBoolean"
                    ? Boolean(v)
                    : v;
          }
          return row;
        });
      if (table === folder) rows = parentsFirst(rows);
      // Batches stay under Postgres's 65535 bind parameters.
      for (let i = 0; i < rows.length; i += 500) {
        await tx.insert(table).values(rows.slice(i, i + 500));
      }
      counts.push(`${name} ${rows.length}`);
    }
  });
  sqlite.close();
  // The WAL may hold rows not yet in the main file, so it moves with it.
  for (const suffix of ["", "-wal", "-shm"]) {
    if (existsSync(path + suffix)) renameSync(path + suffix, `${path}.imported${suffix}`);
  }
  console.log(`Imported ${path} into Postgres: ${counts.join(", ")}`);
}

/** Folders nest, so a parent must be inserted before its children. */
function parentsFirst(rows: Record<string, unknown>[]) {
  const done = new Set<unknown>([null]);
  const out: Record<string, unknown>[] = [];
  let left = rows;
  while (left.length) {
    const ready = left.filter((r) => done.has(r.parentId ?? null));
    if (!ready.length) throw new Error("Folders with a missing parent");
    for (const r of ready) done.add(r.id);
    out.push(...ready);
    left = left.filter((r) => !ready.includes(r));
  }
  return out;
}
