import { describe, expect, it } from "vitest";
import { authCopy } from "./authCopy.js";

describe("evaluator login translations", () => {
  it("provides translated login, validation, network, and sign-out copy in all supported languages", () => {
    for (const language of ["en", "hi", "kn", "mr"] as const) {
      const copy = authCopy[language];
      expect(copy.eyebrow.length).toBeGreaterThan(0);
      expect(copy.title.length).toBeGreaterThan(0);
      expect(copy.username.length).toBeGreaterThan(0);
      expect(copy.password.length).toBeGreaterThan(0);
      expect(copy.required.length).toBeGreaterThan(0);
      expect(copy.logout.length).toBeGreaterThan(0);
      expect(copy.errors.credentials.length).toBeGreaterThan(0);
      expect(copy.errors.network.length).toBeGreaterThan(0);
    }
  });
});
