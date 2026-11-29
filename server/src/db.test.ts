import { describe, expect, it, vi } from "vitest";
import { checkDatabaseConnection, databasePoolConfig } from "./db.js";

describe("PostgreSQL configuration and probe", () => {
  it("uses safe local-development defaults without environment variables", () => {
    const config = databasePoolConfig({});
    expect(config).toMatchObject({
      host: "localhost",
      port: 5433,
      database: "nammafix",
      user: "nammafix",
      password: "nammafix_local_only",
      connectionTimeoutMillis: 2000,
      max: 5
    });
  });

  it("uses configured connection values and falls back for invalid ports or timeouts", () => {
    const config = databasePoolConfig({
      PGHOST: "db.internal",
      PGPORT: "5433",
      PGDATABASE: "civic",
      PGUSER: "app_user",
      PGPASSWORD: "local-test-only",
      PGCONNECT_TIMEOUT_MS: "not-a-number"
    });
    expect(config).toMatchObject({
      host: "db.internal",
      port: 5433,
      database: "civic",
      user: "app_user",
      password: "local-test-only",
      connectionTimeoutMillis: 2000
    });
  });

  it("uses PostgreSQL's internal service port for a future Compose backend", () => {
    const config = databasePoolConfig({ PGHOST: "postgres" });
    expect(config.host).toBe("postgres");
    expect(config.port).toBe(5432);
  });

  it("checks database reachability with SELECT 1 and handles connection rejection", async () => {
    const query = vi.fn().mockResolvedValue({ rows: [{ "?column?": 1 }] });
    expect(await checkDatabaseConnection({ query })).toBe(true);
    expect(query).toHaveBeenCalledWith("SELECT 1");
    expect(await checkDatabaseConnection({ query: vi.fn().mockRejectedValue(new Error("private connection detail")) })).toBe(false);
  });
});
