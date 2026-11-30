import { describe, expect, it, vi } from "vitest";
import type { ComplaintReport } from "@nammafix/shared";
import { PostgresComplaintRepository, type ComplaintDbRow, type ComplaintSqlExecutor } from "./complaintRepository.js";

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
