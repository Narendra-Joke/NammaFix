import { describe, expect, it, vi } from "vitest";
import type { ComplaintReport } from "@nammafix/shared";
import { ComplaintLimitExceededError, PostgresComplaintRepository, type ComplaintDbRow, type ComplaintSqlExecutor } from "./complaintRepository.js";

const referenceId = "NMF-20261130-ABCDE";
const createdAt = new Date("2026-11-30T08:00:00.000Z");
const row: ComplaintDbRow = {
  referenceId,
  description: "Garbage is piling up near Jayanagar.",
  category: "garbage",
  location: "Jayanagar",
  urgency: "medium",
  status: "saved_locally",
  createdAt
};
const report: ComplaintReport = {
  referenceId,
  description: row.description,
  category: "garbage",
  location: row.location,
  urgency: "medium",
  status: "saved_locally",
  createdAt: createdAt.toISOString()
};

describe("PostgreSQL complaint repository", () => {
  it("inserts complaint values through SQL parameters and maps the returned row", async () => {
    const query = vi.fn(async (_text: string, _values?: unknown[]) => ({ rows: [row], rowCount: 1 }));
    const repository = new PostgresComplaintRepository({ query } as ComplaintSqlExecutor);
    const result = await repository.create(4, report);
    const [sql, values] = query.mock.calls[0]!;
    expect(result).toEqual(report);
    expect(sql).toContain("VALUES ($1, $2, $3, $4, $5, $6, $7, $8::timestamptz)");
    expect(sql).not.toContain(referenceId);
    expect(values).toEqual([4, referenceId, report.description, report.category, report.location, report.urgency, report.status, report.createdAt]);
  });

  it("locks one authenticated user's transaction before counting and inserting", async () => {
    const statements: Array<{ sql: string; values?: unknown[] }> = [];
    const client = {
      async query(sql: string, values?: unknown[]) {
        statements.push({ sql, values });
        if (sql.startsWith("SELECT COUNT")) return { rows: [{ count: 4 } as unknown as ComplaintDbRow], rowCount: 1 };
        if (sql.startsWith("INSERT")) return { rows: [row], rowCount: 1 };
        return { rows: [], rowCount: null };
      },
      release: vi.fn()
    };
    const repository = new PostgresComplaintRepository({ query: vi.fn(), connect: async () => client });
    expect(await repository.createWithinLimit(17, report)).toEqual(report);
    expect(statements.map(({ sql }) => sql)).toEqual([
      "BEGIN",
      "SELECT pg_advisory_xact_lock($1::bigint)",
      "SELECT COUNT(*)::int AS count FROM complaints WHERE user_id = $1",
      expect.stringContaining("INSERT INTO complaints"),
      "COMMIT"
    ]);
    expect(statements[1]?.values).toEqual([17]);
    expect(statements[2]?.values).toEqual([17]);
    expect(client.release).toHaveBeenCalledOnce();
  });

  it("rolls back and does not insert when the user already has five complaints", async () => {
    const statements: string[] = [];
    const client = {
      async query(sql: string) {
        statements.push(sql);
        if (sql.startsWith("SELECT COUNT")) return { rows: [{ count: 5 } as unknown as ComplaintDbRow], rowCount: 1 };
        return { rows: [], rowCount: null };
      },
      release: vi.fn()
    };
    const repository = new PostgresComplaintRepository({ query: vi.fn(), connect: async () => client });
    await expect(repository.createWithinLimit(17, report)).rejects.toBeInstanceOf(ComplaintLimitExceededError);
    expect(statements).toEqual(["BEGIN", "SELECT pg_advisory_xact_lock($1::bigint)", "SELECT COUNT(*)::int AS count FROM complaints WHERE user_id = $1", "ROLLBACK"]);
    expect(statements.some((sql) => sql.startsWith("INSERT"))).toBe(false);
    expect(client.release).toHaveBeenCalledOnce();
  });

  it("keeps concurrent PostgreSQL repository creates within the user's limit", async () => {
    let committedCount = 0;
    let lockTail = Promise.resolve();
    const pool = {
      async query() { return { rows: [], rowCount: null }; },
      async connect() {
        let unlock: (() => void) | undefined;
        return {
          async query(sql: string) {
            if (sql.startsWith("SELECT pg_advisory_xact_lock")) {
              const prior = lockTail;
              lockTail = new Promise<void>((resolve) => { unlock = resolve; });
              await prior;
            }
            if (sql.startsWith("SELECT COUNT")) return { rows: [{ count: committedCount } as unknown as ComplaintDbRow], rowCount: 1 };
            if (sql.startsWith("INSERT")) {
              committedCount += 1;
              return { rows: [row], rowCount: 1 };
            }
            if (sql === "COMMIT" || sql === "ROLLBACK") unlock?.();
            return { rows: [], rowCount: null };
          },
          release() { unlock?.(); }
        };
      }
    };
    const repository = new PostgresComplaintRepository(pool);
    const results = await Promise.allSettled(Array.from({ length: 8 }, (_, index) => repository.createWithinLimit(17, {
      ...report,
      referenceId: "NMF-20261130-C" + String(index).padStart(4, "0")
    })));
    expect(results.filter((result) => result.status === "fulfilled")).toHaveLength(5);
    expect(results.filter((result) => result.status === "rejected" && result.reason instanceof ComplaintLimitExceededError)).toHaveLength(3);
    expect(committedCount).toBe(5);
  });

  it("orders list queries newest first and parameterizes single-report lookups", async () => {
    const query = vi.fn(async (_text: string, _values?: unknown[]) => ({ rows: [row], rowCount: 1 }));
    const repository = new PostgresComplaintRepository({ query } as ComplaintSqlExecutor);
    expect(await repository.list(4)).toEqual([report]);
    expect(query.mock.calls[0]![0]).toContain("WHERE user_id = $1 ORDER BY created_at DESC, id DESC");
    expect(query.mock.calls[0]![1]).toEqual([4]);

    expect(await repository.get(4, referenceId)).toEqual(report);
    const [sql, values] = query.mock.calls[1]!;
    expect(sql).toContain("WHERE user_id = $1 AND reference_id = $2");
    expect(sql).not.toContain(referenceId);
    expect(values).toEqual([4, referenceId]);
  });

  it("updates mutable fields without changing the original creation timestamp", async () => {
    const query = vi.fn(async (_text: string, _values?: unknown[]) => ({ rows: [row], rowCount: 1 }));
    const repository = new PostgresComplaintRepository({ query } as ComplaintSqlExecutor);
    await repository.update(4, referenceId, { ...report, location: "Whitefield", urgency: "high" });
    const [sql, values] = query.mock.calls[0]!;
    expect(sql).toContain("updated_at = CURRENT_TIMESTAMP");
    expect(sql).not.toContain("created_at =");
    expect(sql).toContain("WHERE user_id = $6 AND reference_id = $7");
    expect(values).toEqual([report.description, report.category, "Whitefield", "high", report.status, 4, referenceId]);
  });

  it("parameterizes deletes and reports when no row is returned", async () => {
    const query = vi.fn(async (_text: string, _values?: unknown[]) => ({ rows: [], rowCount: 0 }));
    const repository = new PostgresComplaintRepository({ query } as ComplaintSqlExecutor);
    expect(await repository.get(4, referenceId)).toBeNull();
    expect(await repository.delete(4, referenceId)).toBe(false);
    const [sql, values] = query.mock.calls[1]!;
    expect(sql).toContain("DELETE FROM complaints WHERE user_id = $1 AND reference_id = $2");
    expect(sql).not.toContain(referenceId);
    expect(values).toEqual([4, referenceId]);
  });
});
