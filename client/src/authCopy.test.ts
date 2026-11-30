import { describe, expect, it } from "vitest";
import { authCopy } from "./authCopy.js";

describe("authentication translations", () => {
  it("provides complete sign-in and sign-up copy in all supported languages", () => {
    for (const language of ["en", "hi", "kn", "mr"] as const) {
      const copy = authCopy[language];
      expect(copy.eyebrow.length).toBeGreaterThan(0);
      expect(copy.title.length).toBeGreaterThan(0);
      expect(copy.username.length).toBeGreaterThan(0);
      expect(copy.password.length).toBeGreaterThan(0);
      expect(copy.confirmPassword.length).toBeGreaterThan(0);
      expect(copy.registerSubmit.length).toBeGreaterThan(0);
      expect(copy.registered.length).toBeGreaterThan(0);
      expect(copy.passwordMismatch.length).toBeGreaterThan(0);
      expect(copy.required.length).toBeGreaterThan(0);
      expect(copy.logout.length).toBeGreaterThan(0);
      expect(copy.errors.credentials.length).toBeGreaterThan(0);
      expect(copy.errors.network.length).toBeGreaterThan(0);
      expect(copy.errors["username-taken"].length).toBeGreaterThan(0);
      expect(copy.errors["rate-limited"].length).toBeGreaterThan(0);
    }
  });
});
