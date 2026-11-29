import { describe, expect, it, vi } from "vitest";
import { generateUniqueReferenceId } from "./referenceId.js";

describe("complaint reference ID generation", () => {
  it("uses the readable NMF date and five-character format", () => {
    const id = generateUniqueReferenceId([], new Date("2026-11-30T08:00:00.000Z"), () => 0);
    expect(id).toBe("NMF-20261130-AAAAA");
  });

  it("generates a different ID when the first candidate already exists", () => {
    const values = [...Array(5).fill(0), ...Array(5).fill(0.999999)];
    const random = vi.fn(() => values.shift() ?? 0.999999);
    const id = generateUniqueReferenceId(["NMF-20261130-AAAAA"], new Date("2026-11-30T08:00:00.000Z"), random);
    expect(id).toBe("NMF-20261130-99999");
    expect(id).toMatch(/^NMF-20261130-[A-Z0-9]{5}$/);
  });
});
