import { readFile } from "node:fs/promises";
import { randomBytes } from "node:crypto";
import { fileURLToPath } from "node:url";
import { hash } from "bcryptjs";
import { databasePool } from "../db.js";
import { legacyOwnerUsername } from "@nammafix/shared";

export interface MigrationClient {
  query(text: string, values?: unknown[]): Promise<{ rows: Array<Record<string, unknown>> }>;
  release(): void;
}
export interface MigrationPool { connect(): Promise<MigrationClient>; }
const migrationFiles = ["001_create_complaints.sql", "002_users_and_complaint_ownership.sql"];

export async function runMigrations(pool: MigrationPool = databasePool): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT pg_advisory_xact_lock($1)", [714202604]);
    await client.query(`CREATE TABLE IF NOT EXISTS schema_migrations (
      version VARCHAR(128) PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
    )`);
    for (const filename of migrationFiles) {
      const check = await client.query("SELECT version FROM schema_migrations WHERE version = $1", [filename]);
      if (check.rows.length) continue;
      const sql = await readFile(fileURLToPath(new URL(`./migrations/${filename}`, import.meta.url)), "utf8");
      await client.query(sql);
      await client.query("INSERT INTO schema_migrations (version) VALUES ($1)", [filename]);
    }

    const count = await client.query("SELECT COUNT(*)::int AS count FROM complaints WHERE user_id IS NULL");
    const unowned = Number(count.rows[0]?.count ?? 0);
    if (unowned > 0) {
      const existing = await client.query("SELECT id FROM users WHERE username = $1 LIMIT 1", [legacyOwnerUsername]);
      let legacyUserId = existing.rows[0] ? Number(existing.rows[0].id) : null;
      if (!legacyUserId) {
        const oneTimePasswordHash = await hash(randomBytes(32).toString("base64url"), 12);
        const user = await client.query(
          "INSERT INTO users (username, password_hash) VALUES ($1, $2) RETURNING id",
          [legacyOwnerUsername, oneTimePasswordHash]
        );
        legacyUserId = Number(user.rows[0]?.id);
      }
      await client.query("UPDATE complaints SET user_id = $1 WHERE user_id IS NULL", [legacyUserId]);
    }

    const remaining = await client.query("SELECT COUNT(*)::int AS count FROM complaints WHERE user_id IS NULL");
    if (Number(remaining.rows[0]?.count ?? 0) > 0) throw new Error("Complaint ownership migration is incomplete.");
    await client.query("ALTER TABLE complaints ALTER COLUMN user_id SET NOT NULL");
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  runMigrations().then(() => {
    console.log("NammaFix database migrations completed.");
    return databasePool.end();
  }).catch(async () => {
    console.error("NammaFix database migration failed; no migration was committed.");
    await databasePool.end();
    process.exitCode = 1;
  });
}
