import { describe, expect, it } from "vitest";
import {
  credentialsMatch,
  createDemoSessionToken,
  demoAuthConfigFromEnvironment,
  isValidDemoSession,
  sessionCookie,
  type DemoAuthConfig
} from "./auth.js";

const config: DemoAuthConfig = {
  username: "evaluator",
  password: "test-only-password",
  sessionSecret: "test-only-session-secret-with-more-than-32-characters",
  secureCookie: false
};

describe("demo authentication configuration and sessions", () => {
  it("requires all credentials and a session secret of at least 32 bytes", () => {
    expect(demoAuthConfigFromEnvironment({})).toBeNull();
    expect(demoAuthConfigFromEnvironment({
      DEMO_USERNAME: "evaluator",
      DEMO_PASSWORD: "password",
      SESSION_SECRET: "too-short"
    })).toBeNull();
  });

  it("loads valid environment values and enables Secure cookies in production", () => {
    const loaded = demoAuthConfigFromEnvironment({
      DEMO_USERNAME: " evaluator ",
      DEMO_PASSWORD: "password value",
      SESSION_SECRET: "01234567890123456789012345678901",
      NODE_ENV: "production"
    });
    if (!loaded) throw new Error("Expected valid test authentication configuration.");
    expect(loaded).toEqual({
      username: "evaluator",
      password: "password value",
      sessionSecret: "01234567890123456789012345678901",
      secureCookie: true
    });
    expect(sessionCookie("signed-token", loaded)).toContain("; Secure");
  });

  it("matches credentials and rejects a tampered or expired signed session", () => {
    expect(credentialsMatch(config.username, config.password, config)).toBe(true);
    expect(credentialsMatch(config.username, "wrong", config)).toBe(false);
    const now = Date.now();
    const token = createDemoSessionToken(config, now);
    expect(isValidDemoSession(token, config, now)).toBe(true);
    expect(isValidDemoSession(`${token.slice(0, -1)}x`, config, now)).toBe(false);
    expect(isValidDemoSession(createDemoSessionToken(config, now - 9 * 60 * 60 * 1000), config, now)).toBe(false);
  });
});
