import { describe, expect, it, vi } from "vitest";
import { PostgresUserRepository, type UserSqlExecutor } from "./userRepository.js";

describe("PostgreSQL user repository", () => {
  it("uses parameterized statements and maps stored password hashes internally", async () => {
    const query = vi.fn(async (_sql: string, _values?: unknown[]) => ({ rows: [{ id: "8", username: "resident_8", passwordHash: "$2b$hash", createdAt: new Date("2026-11-30T08:00:00.000Z") }] }));
    const repository = new PostgresUserRepository({ query } as UserSqlExecutor);
    expect(await repository.create("resident_8", "hash-value")).toMatchObject({ id: 8, username: "resident_8", passwordHash: "$2b$hash" });
    expect(query.mock.calls[0]![0]).toContain("VALUES ($1, $2)");
    expect(query.mock.calls[0]![1]).toEqual(["resident_8", "hash-value"]);
    expect(await repository.getByUsername("resident_8")).toMatchObject({ id: 8, username: "resident_8" });
    expect(query.mock.calls[1]![1]).toEqual(["resident_8"]);
  });
});
