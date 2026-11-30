import { describe, expect, it } from "vitest";
import { runMigrations, type MigrationClient, type MigrationPool } from "./migrate.js";

interface LegacyComplaint { id: number; referenceId: string; description: string; category: string; location: string; urgency: string; status: string; createdAt: string; userId: number | null; }

function fakePool(complaint: LegacyComplaint | null) {
  const state = { complaint: complaint ? { ...complaint } : null, migrations: new Set<string>(), userId: 17, committed: false, rolledBack: false, insertUserCount: 0, insertedUsername: "", insertedPasswordHash: "" };
  const client: MigrationClient = {
    async query(sql, values = []) {
      const normalized = sql.trim().toLowerCase();
      if (normalized.startsWith("select version from schema_migrations")) {
        const version = String(values[0]);
        return { rows: state.migrations.has(version) ? [{ version }] : [] };
      }
      if (normalized.startsWith("select id from users")) return { rows: [] };
      if (normalized.startsWith("insert into schema_migrations")) { state.migrations.add(String(values[0])); return { rows: [] }; }
      if (normalized.startsWith("select count(*)::int as count from complaints where user_id is null")) {
        return { rows: [{ count: state.complaint && state.complaint.userId === null ? 1 : 0 }] };
      }
      if (normalized.startsWith("insert into users")) { state.insertUserCount += 1; state.insertedUsername = String(values[0]); state.insertedPasswordHash = String(values[1]); return { rows: [{ id: state.userId }] }; }
      if (normalized.startsWith("update complaints set user_id")) {
        if (state.complaint?.userId === null) state.complaint.userId = Number(values[0]);
        return { rows: [] };
      }
      if (normalized === "commit") { state.committed = true; return { rows: [] }; }
      if (normalized === "rollback") { state.rolledBack = true; return { rows: [] }; }
      return { rows: [] };
    },
    release() {}
  };
  const pool: MigrationPool = { async connect() { return client; } };
  return { pool, state };
}

const existing: LegacyComplaint = { id: 23, referenceId: "NMF-20261130-ABCDE", description: "Existing report remains intact.", category: "garbage", location: "Jayanagar", urgency: "medium", status: "saved_locally", createdAt: "2026-11-30T08:00:00.000Z", userId: null };

describe("user ownership migration", () => {
  it("preserves each legacy complaint field and associates it with a reserved legacy database owner", async () => {
    const { pool, state } = fakePool(existing);
    await runMigrations(pool);
    expect(state.committed).toBe(true);
    expect(state.rolledBack).toBe(false);
    expect(state.complaint).toEqual({ ...existing, userId: 17 });
    expect(state.migrations).toEqual(new Set(["001_create_complaints.sql", "002_users_and_complaint_ownership.sql"]));
    expect(state.insertUserCount).toBe(1);
    expect(state.insertedUsername).toBe("legacy_owner");
    expect(state.insertedPasswordHash).toMatch(/^\$2[aby]\$/);
    expect(state.insertedPasswordHash).not.toContain("random");
  });

  it("allows a new empty installation without creating a legacy user", async () => {
    const { pool, state } = fakePool(null);
    await expect(runMigrations(pool)).resolves.toBeUndefined();
    expect(state.committed).toBe(true);
    expect(state.insertUserCount).toBe(0);
  });
});
