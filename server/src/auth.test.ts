import { describe, expect, it } from "vitest";
import { createDemoSessionToken, demoAuthConfigFromEnvironment, isValidDemoSession, readSessionIdentity, sessionCookie, type DemoAuthConfig } from "./auth.js";

const config: DemoAuthConfig = { sessionSecret: "test-only-session-secret-with-more-than-32-characters", secureCookie: false };

describe("signed user sessions", () => {
  it("requires a sufficiently long session secret without requiring evaluator credentials", () => {
    expect(demoAuthConfigFromEnvironment({})).toBeNull();
    expect(demoAuthConfigFromEnvironment({ SESSION_SECRET: "too-short" })).toBeNull();
    expect(demoAuthConfigFromEnvironment({ SESSION_SECRET: "01234567890123456789012345678901" })).toMatchObject({ secureCookie: false });
    const production = demoAuthConfigFromEnvironment({ SESSION_SECRET: "01234567890123456789012345678901", NODE_ENV: "production" });
    expect(sessionCookie("signed-token", production!)).toContain("; Secure");
  });

  it("signs user identity, rejects tampering and expiry, and creates a new nonce per login", () => {
    const now = Date.now();
    const first = createDemoSessionToken(config, { id: 5, username: "resident_5" }, now);
    const next = createDemoSessionToken(config, { id: 5, username: "resident_5" }, now);
    expect(readSessionIdentity(first, config, now)).toEqual({ id: 5, username: "resident_5" });
    expect(first).not.toBe(next);
    const [payload, signature] = first.split(".");
    expect(isValidDemoSession(`${payload}.${signature === "A" ? "B" : "A"}${signature!.slice(1)}`, config, now)).toBe(false);
    expect(isValidDemoSession(createDemoSessionToken(config, { id: 5, username: "resident_5" }, now - 9 * 60 * 60 * 1000), config, now)).toBe(false);
  });
});
