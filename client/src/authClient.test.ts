import { describe, expect, it } from "vitest";
import { createAuthClient } from "./authClient.js";

const sessionBody = { authenticated: true, username: "evaluator" };

function createFetchMock(status: number, body: unknown) {
  const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
  const fetcher = (async (input: RequestInfo | URL, init?: RequestInit) => {
    calls.push({ input, init });
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  }) as typeof fetch;
  return { fetcher, calls };
}

describe("frontend evaluator authentication API", () => {
  it("restores an existing authenticated session with credentials included", async () => {
    const mock = createFetchMock(200, sessionBody);
    const session = await createAuthClient(mock.fetcher).currentSession();
    expect(session).toEqual({ username: "evaluator" });
    expect(mock.calls[0]?.input).toBe("/api/auth/me");
    expect(mock.calls[0]?.init).toMatchObject({ method: "GET", credentials: "include" });
  });

  it("treats an unauthenticated session response as signed out", async () => {
    const mock = createFetchMock(401, { authenticated: false });
    expect(await createAuthClient(mock.fetcher).currentSession()).toBeNull();
  });

  it("sends login credentials in the request and includes cookie credentials", async () => {
    const mock = createFetchMock(200, sessionBody);
    const session = await createAuthClient(mock.fetcher).login("evaluator", "not-hardcoded-here");
    expect(session).toEqual({ username: "evaluator" });
    expect(mock.calls[0]?.input).toBe("/api/auth/login");
    expect(mock.calls[0]?.init).toMatchObject({
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "evaluator", password: "not-hardcoded-here" })
    });
  });

  it("reports invalid credentials and server network failures with safe error codes", async () => {
    const invalid = createFetchMock(401, { error: "Invalid username or password." });
    await expect(createAuthClient(invalid.fetcher).login("evaluator", "wrong")).rejects.toMatchObject({ code: "credentials" });

    const fetcher = (async () => { throw new TypeError("network details are not exposed"); }) as typeof fetch;
    await expect(createAuthClient(fetcher).currentSession()).rejects.toMatchObject({ code: "network" });
  });

  it("logs out through the API with cookies included", async () => {
    const mock = createFetchMock(200, { authenticated: false });
    await expect(createAuthClient(mock.fetcher).logout()).resolves.toBeUndefined();
    expect(mock.calls[0]?.input).toBe("/api/auth/logout");
    expect(mock.calls[0]?.init).toMatchObject({ method: "POST", credentials: "include" });
  });
});
