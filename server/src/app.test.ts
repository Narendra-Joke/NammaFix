import { afterEach, describe, expect, it, vi } from "vitest";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import type { ComplaintReport } from "@nammafix/shared";
import { createApp } from "./app.js";
import {
  DEMO_SESSION_COOKIE,
  DEMO_SESSION_MAX_AGE_SECONDS,
  createDemoSessionToken,
  type DemoAuthConfig
} from "./auth.js";
import type { ComplaintRepository } from "./complaintRepository.js";

const servers: Server[] = [];
const testAuthConfig: DemoAuthConfig = {
  username: "evaluator",
  password: "test-only-password",
  sessionSecret: "test-only-session-secret-with-more-than-32-characters",
  secureCookie: false
};
const validSessionCookie = `${DEMO_SESSION_COOKIE}=${createDemoSessionToken(testAuthConfig)}`;
const validReport: ComplaintReport = {
  referenceId: "NMF-20261130-ABCDE",
  description: "Garbage is piling up near Jayanagar.",
  category: "garbage",
  location: "Jayanagar",
  urgency: "medium",
  status: "saved_locally",
  createdAt: "2026-11-30T08:00:00.000Z"
};
const emptyRepository: ComplaintRepository = {
  create: async (report) => report,
  list: async () => [],
  get: async () => null,
  update: async () => null,
  delete: async () => false
};

async function requestApp(
  databaseCheck: () => Promise<boolean>,
  path: string,
  repository: ComplaintRepository = emptyRepository,
  init?: RequestInit,
  cookie: string | null = validSessionCookie,
  authConfig: DemoAuthConfig | null = testAuthConfig
) {
  const server = createApp(databaseCheck, repository, authConfig).listen(0, "127.0.0.1");
  servers.push(server);
  await new Promise<void>((resolve, reject) => {
    server.once("error", reject);
    server.once("listening", resolve);
  });
  const address = server.address() as AddressInfo;
  const headers = new Headers(init?.headers);
  if (cookie) headers.set("cookie", cookie);
  const response = await fetch(`http://127.0.0.1:${address.port}${path}`, { ...init, headers });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) as unknown : null, setCookie: response.headers.get("set-cookie") };
}

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  })));
});

describe("Express database health endpoint", () => {
  it("preserves the existing application health response", async () => {
    expect(await requestApp(async () => true, "/api/health", emptyRepository, undefined, null)).toMatchObject({ status: 200, body: { status: "ok" } });
  });

  it("returns a clear success when the database probe succeeds", async () => {
    expect(await requestApp(async () => true, "/api/health/db", emptyRepository, undefined, null)).toMatchObject({
      status: 200,
      body: { status: "ok", database: "connected" }
    });
  });

  it("returns a safe unavailable response for a failed or throwing database probe", async () => {
    const failed = await requestApp(async () => false, "/api/health/db");
    const rejected = await requestApp(async () => { throw new Error("secret host and password"); }, "/api/health/db");
    expect(failed).toMatchObject({ status: 503, body: { status: "unavailable", database: "disconnected" } });
    expect(rejected).toMatchObject(failed);
    expect(JSON.stringify(rejected.body)).not.toContain("secret");
  });
});

describe("demo session authentication", () => {
  it("logs in and sets an eight-hour HttpOnly SameSite=Strict cookie", async () => {
    const login = await requestApp(async () => true, "/api/auth/login", emptyRepository, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ username: testAuthConfig.username, password: testAuthConfig.password })
    }, null);
    expect(login.status).toBe(200);
    expect(login.body).toEqual({ authenticated: true, username: testAuthConfig.username });
    expect(login.setCookie).toContain("HttpOnly");
    expect(login.setCookie).toContain("SameSite=Strict");
    expect(login.setCookie).toContain("Path=/");
    expect(login.setCookie).toContain(`Max-Age=${DEMO_SESSION_MAX_AGE_SECONDS}`);
    expect(login.setCookie).not.toContain("Secure");

    const cookie = login.setCookie!.split(";")[0]!;
    const me = await requestApp(async () => true, "/api/auth/me", emptyRepository, undefined, cookie);
    expect(me).toMatchObject({ status: 200, body: { authenticated: true, username: testAuthConfig.username } });
    const complaints = await requestApp(async () => true, "/api/complaints", emptyRepository, undefined, cookie);
    expect(complaints).toMatchObject({ status: 200, body: [] });
  });

  it("rejects invalid credentials without revealing which value was wrong", async () => {
    for (const body of [
      { username: "wrong-user", password: testAuthConfig.password },
      { username: testAuthConfig.username, password: "wrong-password" },
      { username: "", password: "" }
    ]) {
      const response = await requestApp(async () => true, "/api/auth/login", emptyRepository, {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
      }, null);
      expect(response.status).toBe(401);
      expect(response.body).toEqual({ error: "Invalid username or password." });
      expect(response.setCookie).toBeNull();
    }
  });

  it("rejects unauthenticated complaint requests before touching the repository", async () => {
    const list = vi.fn(async () => []);
    const getReport = vi.fn(async () => null);
    const create = vi.fn(async (report: ComplaintReport) => report);
    const update = vi.fn(async () => null);
    const deleteReport = vi.fn(async () => false);
    const repository: ComplaintRepository = { ...emptyRepository, list, get: getReport, create, update, delete: deleteReport };
    const get = await requestApp(async () => true, "/api/complaints", repository, undefined, null);
    const post = await requestApp(async () => true, "/api/complaints", repository, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(validReport)
    }, null);
    const itemPath = `/api/complaints/${validReport.referenceId}`;
    const item = await requestApp(async () => true, itemPath, repository, undefined, null);
    const put = await requestApp(async () => true, itemPath, repository, {
      method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(validReport)
    }, null);
    const del = await requestApp(async () => true, itemPath, repository, { method: "DELETE" }, null);
    for (const response of [get, post, item, put, del]) {
      expect(response).toMatchObject({ status: 401, body: { error: "Authentication required." } });
    }
    expect(list).not.toHaveBeenCalled();
    expect(getReport).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    expect(update).not.toHaveBeenCalled();
    expect(deleteReport).not.toHaveBeenCalled();
  });

  it("expires the browser cookie on logout and rejects expired or invalid sessions", async () => {
    const expiredToken = createDemoSessionToken(testAuthConfig, Date.now() - (DEMO_SESSION_MAX_AGE_SECONDS + 1) * 1000);
    const expired = await requestApp(async () => true, "/api/auth/me", emptyRepository, undefined, `${DEMO_SESSION_COOKIE}=${expiredToken}`);
    const invalid = await requestApp(async () => true, "/api/auth/me", emptyRepository, undefined, `${DEMO_SESSION_COOKIE}=invalid.token`);
    expect(expired.status).toBe(401);
    expect(invalid.status).toBe(401);

    const logout = await requestApp(async () => true, "/api/auth/logout", emptyRepository, { method: "POST" }, validSessionCookie);
    expect(logout).toMatchObject({ status: 200, body: { authenticated: false } });
    expect(logout.setCookie).toContain("Max-Age=0");
    expect(logout.setCookie).toContain("HttpOnly");
    const afterLogout = await requestApp(async () => true, "/api/auth/me", emptyRepository, undefined, null);
    expect(afterLogout.status).toBe(401);
  });

  it("fails closed when configuration is missing while keeping health public", async () => {
    const login = await requestApp(async () => true, "/api/auth/login", emptyRepository, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ username: "x", password: "y" })
    }, null, null);
    const complaints = await requestApp(async () => true, "/api/complaints", emptyRepository, undefined, null, null);
    const health = await requestApp(async () => true, "/api/health", emptyRepository, undefined, null, null);
    expect(login.status).toBe(503);
    expect(complaints.status).toBe(503);
    expect(health).toMatchObject({ status: 200, body: { status: "ok" } });
  });
});

describe("complaint REST endpoints", () => {
  it("creates a validated report and returns 201", async () => {
    const create = vi.fn(async (report: ComplaintReport) => report);
    const repository: ComplaintRepository = { ...emptyRepository, create };
    const response = await requestApp(async () => true, "/api/complaints", repository, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(validReport)
    });
    expect(response).toMatchObject({ status: 201, body: validReport });
    expect(create).toHaveBeenCalledWith(validReport);
  });

  it("rejects invalid reports and malformed JSON with 400", async () => {
    const create = vi.fn(async (report: ComplaintReport) => report);
    const repository: ComplaintRepository = { ...emptyRepository, create };
    const invalid = await requestApp(async () => true, "/api/complaints", repository, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...validReport, category: "unknown" })
    });
    const malformed = await requestApp(async () => true, "/api/complaints", repository, {
      method: "POST", headers: { "content-type": "application/json" }, body: "{broken json"
    });
    expect(invalid.status).toBe(400);
    expect(malformed.status).toBe(400);
    expect(create).not.toHaveBeenCalled();
  });

  it("lists reports and retrieves an individual report", async () => {
    const list = vi.fn(async () => [validReport]);
    const get = vi.fn(async (referenceId: string) => referenceId === validReport.referenceId ? validReport : null);
    const repository: ComplaintRepository = { ...emptyRepository, list, get };
    const collection = await requestApp(async () => true, "/api/complaints", repository);
    const item = await requestApp(async () => true, `/api/complaints/${validReport.referenceId}`, repository);
    expect(collection).toMatchObject({ status: 200, body: [validReport] });
    expect(item).toMatchObject({ status: 200, body: validReport });
    expect(list).toHaveBeenCalledOnce();
    expect(get).toHaveBeenCalledWith(validReport.referenceId);
  });

  it("returns 404 for missing reports and 400 for invalid reference IDs", async () => {
    const repository: ComplaintRepository = { ...emptyRepository, get: vi.fn(async () => null) };
    const missing = await requestApp(async () => true, "/api/complaints/NMF-20261130-ABCDE", repository);
    const invalid = await requestApp(async () => true, "/api/complaints/not-a-reference", repository);
    expect(missing.status).toBe(404);
    expect(invalid.status).toBe(400);
  });

  it("updates an existing report and rejects a reference ID mismatch", async () => {
    const update = vi.fn(async (_referenceId: string, report: ComplaintReport) => report);
    const repository: ComplaintRepository = { ...emptyRepository, update };
    const updatedReport = { ...validReport, location: "Whitefield", urgency: "high" as const };
    const updated = await requestApp(async () => true, `/api/complaints/${validReport.referenceId}`, repository, {
      method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(updatedReport)
    });
    const mismatched = await requestApp(async () => true, "/api/complaints/NMF-20261130-AAAAA", repository, {
      method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(updatedReport)
    });
    expect(updated).toMatchObject({ status: 200, body: updatedReport });
    expect(mismatched.status).toBe(400);
    expect(update).toHaveBeenCalledOnce();
    expect(update).toHaveBeenCalledWith(validReport.referenceId, updatedReport);
  });

  it("returns 404 when an update target does not exist", async () => {
    const repository: ComplaintRepository = { ...emptyRepository, update: vi.fn(async () => null) };
    const response = await requestApp(async () => true, `/api/complaints/${validReport.referenceId}`, repository, {
      method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(validReport)
    });
    expect(response.status).toBe(404);
  });

  it("deletes reports with 204 and returns 404 when absent", async () => {
    const deleteReport = vi.fn(async (referenceId: string) => referenceId === validReport.referenceId);
    const repository: ComplaintRepository = { ...emptyRepository, delete: deleteReport };
    const deleted = await requestApp(async () => true, `/api/complaints/${validReport.referenceId}`, repository, { method: "DELETE" });
    const missing = await requestApp(async () => true, "/api/complaints/NMF-20261130-AAAAA", repository, { method: "DELETE" });
    expect(deleted).toMatchObject({ status: 204, body: null });
    expect(missing.status).toBe(404);
  });

  it("returns safe 500 responses when database operations fail", async () => {
    const repository: ComplaintRepository = {
      ...emptyRepository,
      list: async () => { throw new Error("private SQL and database details"); },
      create: async () => { throw new Error("private SQL and database details"); }
    };
    const read = await requestApp(async () => true, "/api/complaints", repository);
    const write = await requestApp(async () => true, "/api/complaints", repository, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(validReport)
    });
    expect(read).toMatchObject({ status: 500, body: { error: "Unable to retrieve complaints." } });
    expect(write).toMatchObject({ status: 500, body: { error: "Unable to create complaint." } });
    expect(JSON.stringify([read, write])).not.toContain("private");
  });
});
