import { afterEach, describe, expect, it, vi } from "vitest";
import { hashSync } from "bcryptjs";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import type { ComplaintReport } from "@nammafix/shared";
import { createApp } from "./app.js";
import { DEMO_SESSION_COOKIE, createDemoSessionToken, type DemoAuthConfig } from "./auth.js";
import { COMPLAINT_LIMIT_MESSAGE, ComplaintLimitExceededError, type ComplaintRepository } from "./complaintRepository.js";
import type { UserRecord, UserRepository } from "./userRepository.js";

const servers: Server[] = [];
const authConfig: DemoAuthConfig = { sessionSecret: "test-only-session-secret-with-more-than-32-characters", secureCookie: false };
const report: ComplaintReport = { referenceId: "NMF-20261130-ABCDE", description: "Garbage is piling up near Jayanagar.", category: "garbage", location: "Jayanagar", urgency: "medium", status: "saved_locally", createdAt: "2026-11-30T08:00:00.000Z" };
const makeUser = (id = 1, username = "evaluator", password = "test-only-password"): UserRecord => ({ id, username, passwordHash: hashSync(password, 4), createdAt: "2026-11-30T08:00:00.000Z" });

function createMemoryUsers(initial: UserRecord[] = [makeUser()]) {
  const records = new Map(initial.map((user) => [user.username, user]));
  let nextId = Math.max(0, ...initial.map((user) => user.id)) + 1;
  const repository: UserRepository = {
    async create(username, passwordHash) {
      if (records.has(username)) throw Object.assign(new Error("duplicate"), { code: "23505" });
      const user = { id: nextId++, username, passwordHash, createdAt: new Date().toISOString() };
      records.set(username, user);
      return user;
    },
    async getByUsername(username) { return records.get(username) ?? null; },
    async getById(id) { return [...records.values()].find((user) => user.id === id) ?? null; }
  };
  return { repository, records };
}

function createMemoryComplaints(initial: Array<{ userId: number; report: ComplaintReport }> = []) {
  const records = new Map(initial.map(({ userId, report: item }) => [`${userId}:${item.referenceId}`, item]));
  let createQueue = Promise.resolve();
  const repository: ComplaintRepository = {
    async create(userId, item) {
      const key = `${userId}:${item.referenceId}`;
      if ([...records.keys()].some((stored) => stored.endsWith(`:${item.referenceId}`))) throw Object.assign(new Error("duplicate"), { code: "23505" });
      records.set(key, item); return item;
    },
    async createWithinLimit(userId, item) {
      let release!: () => void;
      const previous = createQueue;
      createQueue = new Promise<void>((resolve) => { release = resolve; });
      await previous;
      try {
        const count = [...records.keys()].filter((key) => key.startsWith(`${userId}:`)).length;
        if (count >= 5) throw new ComplaintLimitExceededError();
        return await repository.create(userId, item);
      } finally { release(); }
    },
    async list(userId) { return [...records.entries()].filter(([key]) => key.startsWith(`${userId}:`)).map(([, item]) => item); },
    async get(userId, referenceId) { return records.get(`${userId}:${referenceId}`) ?? null; },
    async update(userId, referenceId, item) {
      const key = `${userId}:${referenceId}`;
      if (!records.has(key)) return null;
      records.set(key, item); return item;
    },
    async delete(userId, referenceId) { return records.delete(`${userId}:${referenceId}`); }
  };
  return { repository, records };
}

const defaultUsers = createMemoryUsers();
const defaultComplaints = createMemoryComplaints();
const session = (id = 1, username = "evaluator") => `${DEMO_SESSION_COOKIE}=${createDemoSessionToken(authConfig, { id, username })}`;

async function requestApp(path: string, repository: ComplaintRepository = defaultComplaints.repository, init?: RequestInit, cookie: string | null = session(), users: UserRepository = defaultUsers.repository, config: DemoAuthConfig | null = authConfig) {
  const server = createApp(async () => true, repository, config, users).listen(0, "127.0.0.1");
  servers.push(server);
  await new Promise<void>((resolve, reject) => { server.once("error", reject); server.once("listening", resolve); });
  const address = server.address() as AddressInfo;
  const headers = new Headers(init?.headers);
  if (cookie) headers.set("cookie", cookie);
  const response = await fetch(`http://127.0.0.1:${address.port}${path}`, { ...init, headers });
  const text = await response.text();
  return { status: response.status, body: text ? JSON.parse(text) as unknown : null, setCookie: response.headers.get("set-cookie") };
}
const json = (body: unknown): RequestInit => ({ method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });

afterEach(async () => {
  await Promise.all(servers.splice(0).map((server) => new Promise<void>((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))));
});

describe("multi-user authentication", () => {
  it("keeps health endpoints public", async () => {
    expect(await requestApp("/api/health", undefined, undefined, null)).toMatchObject({ status: 200, body: { status: "ok" } });
    expect(await requestApp("/api/health/db", undefined, undefined, null)).toMatchObject({ status: 200, body: { status: "ok", database: "connected" } });
  });

  it("registers normalized usernames, hashes passwords, and never returns the hash", async () => {
    const users = createMemoryUsers();
    const response = await requestApp("/api/auth/register", undefined, json({ username: "User1", password: "user1", confirmPassword: "user1" }), null, users.repository);
    expect(response.status).toBe(201);
    expect(response.body).toEqual({ registered: true, username: "user1" });
    expect(response.setCookie).toBeNull();
    expect(users.records.get("user1")?.passwordHash).not.toBe("user1");
    const login = await requestApp("/api/auth/login", undefined, json({ username: "user1", password: "user1" }), null, users.repository);
    expect(login).toMatchObject({ status: 200, body: { authenticated: true, username: "user1" } });
    for (const username of ["user2", "user3"]) {
      const registered = await requestApp("/api/auth/register", undefined, json({ username, password: "user1", confirmPassword: "user1" }), null, users.repository);
      expect(registered.status).toBe(201);
    }
  });

  it("rejects duplicate names, mismatched passwords, and invalid registration input", async () => {
    const users = createMemoryUsers();
    const payload = { username: "evaluator", password: "user1", confirmPassword: "user1" };
    expect((await requestApp("/api/auth/register", undefined, json(payload), null, users.repository)).status).toBe(409);
    expect((await requestApp("/api/auth/register", undefined, json({ ...payload, username: "new_user", confirmPassword: "other" }), null, users.repository)).status).toBe(400);
    expect((await requestApp("/api/auth/register", undefined, json({ ...payload, username: "x", password: "abc", confirmPassword: "abc" }), null, users.repository)).status).toBe(400);
    expect((await requestApp("/api/auth/register", undefined, json({ ...payload, username: "legacy_owner" }), null, users.repository)).status).toBe(400);
    expect((await requestApp("/api/auth/register", undefined, json({ ...payload, username: "user2" }), null, users.repository)).status).toBe(201);
  });

  it("logs in with a valid password and rejects invalid credentials", async () => {
    const users = createMemoryUsers();
    const loggedIn = await requestApp("/api/auth/login", undefined, json({ username: "EVALUATOR", password: "test-only-password" }), null, users.repository);
    expect(loggedIn).toMatchObject({ status: 200, body: { authenticated: true, id: 1, username: "evaluator" } });
    expect(loggedIn.setCookie).toContain("HttpOnly");
    expect(loggedIn.setCookie).toContain("SameSite=Strict");
    expect((await requestApp("/api/auth/login", undefined, json({ username: "evaluator", password: "wrong" }), null, users.repository)).status).toBe(401);
  });

  it("requires an authenticated user and rejects expired sessions", async () => {
    expect((await requestApp("/api/complaints", undefined, undefined, null)).status).toBe(401);
    const old = `${DEMO_SESSION_COOKIE}=${createDemoSessionToken(authConfig, { id: 1, username: "evaluator" }, Date.now() - 9 * 60 * 60 * 1000)}`;
    expect((await requestApp("/api/complaints", undefined, undefined, old)).status).toBe(401);
    expect((await requestApp("/api/auth/logout", undefined, { method: "POST" }, session())).setCookie).toContain("Max-Age=0");
  });
});

describe("complaint ownership APIs", () => {
  it("creates a report for its authenticated owner and lists only that user's reports", async () => {
    const users = createMemoryUsers([makeUser(1, "evaluator"), makeUser(2, "resident_two", "other-password")]);
    const complaints = createMemoryComplaints();
    const created = await requestApp("/api/complaints", complaints.repository, json(report), session(1), users.repository);
    expect(created).toMatchObject({ status: 201, body: report });
    expect((await requestApp("/api/complaints", complaints.repository, undefined, session(2, "resident_two"), users.repository)).body).toEqual([]);
  });

  it("allows a user to create five complaints and rejects the sixth with the clear limit message", async () => {
    const complaints = createMemoryComplaints();
    const created = [];
    for (let index = 0; index < 5; index += 1) {
      created.push(await requestApp("/api/complaints", complaints.repository, json({ ...report, referenceId: `NMF-20261130-ABC${index}X` })));
    }
    expect(created.map((result) => result.status)).toEqual([201, 201, 201, 201, 201]);
    expect(await requestApp("/api/complaints", complaints.repository, json({ ...report, referenceId: "NMF-20261130-ABCDE" }))).toMatchObject({
      status: 409,
      body: { code: "COMPLAINT_LIMIT", error: COMPLAINT_LIMIT_MESSAGE }
    });
  });

  it("allows another complaint after deleting one and keeps limits isolated by authenticated user", async () => {
    const users = createMemoryUsers([makeUser(1, "resident_one"), makeUser(2, "resident_two", "other-password")]);
    const initial = Array.from({ length: 5 }, (_, index) => ({ userId: 1, report: { ...report, referenceId: `NMF-20261130-ABC${index}X` } }));
    const complaints = createMemoryComplaints(initial);
    const deleteResponse = await requestApp("/api/complaints/NMF-20261130-ABC0X", complaints.repository, { method: "DELETE" }, session(1, "resident_one"), users.repository);
    expect(deleteResponse.status).toBe(204);
    const afterDelete = await requestApp("/api/complaints", complaints.repository, json({ ...report, referenceId: "NMF-20261130-NEW01" }), session(1, "resident_one"), users.repository);
    expect(afterDelete.status).toBe(201);
    const userB = await requestApp("/api/complaints", complaints.repository, json({ ...report, referenceId: "NMF-20261130-USERB" }), session(2, "resident_two"), users.repository);
    expect(userB.status).toBe(201);
  });

  it("uses only the session user ID even if a request includes another user's ID", async () => {
    const users = createMemoryUsers([makeUser(1, "resident_one"), makeUser(2, "resident_two", "other-password")]);
    const initial = Array.from({ length: 5 }, (_, index) => ({ userId: 1, report: { ...report, referenceId: `NMF-20261130-ABC${index}X` } }));
    const complaints = createMemoryComplaints(initial);
    const response = await requestApp("/api/complaints", complaints.repository, json({ ...report, referenceId: "NMF-20261130-ATTAC", userId: 2 }), session(1, "resident_one"), users.repository);
    expect(response.status).toBe(409);
    expect(complaints.records.has(`2:${report.referenceId}`)).toBe(false);
  });

  it("serializes concurrent creates so a user cannot exceed five complaints", async () => {
    const complaints = createMemoryComplaints();
    const responses = await Promise.all(Array.from({ length: 8 }, (_, index) => requestApp(
      "/api/complaints", complaints.repository, json({ ...report, referenceId: `NMF-20261130-CC${String(index).padStart(3, "0")}` })
    )));
    expect(responses.filter((result) => result.status === 201)).toHaveLength(5);
    expect(responses.filter((result) => result.status === 409)).toHaveLength(3);
    expect((await complaints.repository.list(1))).toHaveLength(5);
  });

  it("prevents a different user from reading, updating, or deleting another user's report", async () => {
    const users = createMemoryUsers([makeUser(1, "evaluator"), makeUser(2, "resident_two", "other-password")]);
    const complaints = createMemoryComplaints([{ userId: 1, report }]);
    const itemPath = `/api/complaints/${report.referenceId}`;
    expect((await requestApp(itemPath, complaints.repository, undefined, session(2, "resident_two"), users.repository)).status).toBe(404);
    expect((await requestApp(itemPath, complaints.repository, { ...json(report), method: "PUT" }, session(2, "resident_two"), users.repository)).status).toBe(404);
    expect((await requestApp(itemPath, complaints.repository, { method: "DELETE" }, session(2, "resident_two"), users.repository)).status).toBe(404);
    expect(complaints.records.get(`1:${report.referenceId}`)).toEqual(report);
  });

  it("validates report input and hides database errors", async () => {
    const bad = await requestApp("/api/complaints", undefined, json({ ...report, category: "wrong" }));
    const failing: ComplaintRepository = { ...defaultComplaints.repository, list: async () => { throw new Error("secret SQL/password"); } };
    const failure = await requestApp("/api/complaints", failing);
    expect(bad.status).toBe(400);
    expect(failure).toMatchObject({ status: 500, body: { error: "Unable to retrieve complaints." } });
    expect(JSON.stringify(failure.body)).not.toContain("secret");
  });
});
