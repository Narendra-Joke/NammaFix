import { Pool, type PoolConfig } from "pg";
import { fileURLToPath } from "node:url";

export interface DatabaseEnvironment {
  PGHOST?: string;
  PGPORT?: string;
  PGDATABASE?: string;
  PGUSER?: string;
  PGPASSWORD?: string;
  PGCONNECT_TIMEOUT_MS?: string;
}

try {
  process.loadEnvFile(fileURLToPath(new URL("../../.env", import.meta.url)));
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
    console.warn("Local environment file could not be loaded; using process environment and defaults.");
  }
}

function configuredString(value: string | undefined, fallback: string): string {
  return value?.trim() ? value.trim() : fallback;
}

function configuredInteger(value: string | undefined, fallback: number, min: number, max: number): number {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= min && parsed <= max ? parsed : fallback;
}

export function databasePoolConfig(environment: DatabaseEnvironment = process.env): PoolConfig {
  const host = configuredString(environment.PGHOST, "localhost");
  const defaultPort = host === "postgres" ? 5432 : 5433;
  return {
    host,
    port: configuredInteger(environment.PGPORT, defaultPort, 1, 65535),
    database: configuredString(environment.PGDATABASE, "nammafix"),
    user: configuredString(environment.PGUSER, "nammafix"),
    password: configuredString(environment.PGPASSWORD, "nammafix_local_only"),
    connectionTimeoutMillis: configuredInteger(environment.PGCONNECT_TIMEOUT_MS, 2000, 100, 60000),
    idleTimeoutMillis: 30000,
    max: 5
  };
}

export const databasePool = new Pool(databasePoolConfig());

databasePool.on("error", () => {
  console.error("Unexpected PostgreSQL pool error; database health is unavailable.");
});

export interface DatabaseProbe {
  query(text: string): Promise<unknown>;
}

export async function checkDatabaseConnection(probe: DatabaseProbe = databasePool): Promise<boolean> {
  try {
    await probe.query("SELECT 1");
    return true;
  } catch {
    return false;
  }
}

export async function closeDatabasePool(): Promise<void> {
  await databasePool.end();
}
