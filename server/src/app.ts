import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { compare, hash } from "bcryptjs";
import { complaintReportSchema, loginRequestSchema, registerRequestSchema } from "@nammafix/shared";
import { checkDatabaseConnection } from "./db.js";
import { COMPLAINT_LIMIT_MESSAGE, ComplaintLimitExceededError, PostgresComplaintRepository, type ComplaintRepository } from "./complaintRepository.js";
import { PostgresUserRepository, type UserRecord, type UserRepository } from "./userRepository.js";
import {
  clearedSessionCookie, createDemoSessionToken, demoAuthConfigFromEnvironment,
  readDemoSessionCookie, readSessionIdentity, sessionCookie, type DemoAuthConfig
} from "./auth.js";

declare global { namespace Express { interface Request { authUser?: Pick<UserRecord, "id" | "username">; } } }
export type DatabaseHealthCheck = () => Promise<boolean>;

function createRateLimiter(maximum: number, windowMs: number): RequestHandler {
  const attempts = new Map<string, number[]>();
  return (request, response, next) => {
    const now = Date.now();
    const key = `${request.ip ?? "unknown"}:${request.path}`;
    const recent = (attempts.get(key) ?? []).filter((time) => now - time < windowMs);
    if (recent.length >= maximum) {
      response.status(429).json({ error: "Too many attempts. Please wait and try again." });
      return;
    }
    recent.push(now);
    attempts.set(key, recent);
    if (attempts.size > 5000) {
      for (const [storedKey, times] of attempts) if (!times.some((time) => now - time < windowMs)) attempts.delete(storedKey);
    }
    next();
  };
}

function authenticationRequired(config: DemoAuthConfig | null, users: UserRepository): RequestHandler {
  return async (request, response, next) => {
    if (!config) { response.status(503).json({ error: "Authentication is not configured." }); return; }
    const identity = readSessionIdentity(readDemoSessionCookie(request.headers.cookie), config);
    if (!identity) { response.status(401).json({ error: "Authentication required." }); return; }
    try {
      const user = await users.getById(identity.id);
      if (!user || user.username !== identity.username) { response.status(401).json({ error: "Authentication required." }); return; }
      request.authUser = { id: user.id, username: user.username };
      next();
    } catch { response.status(500).json({ error: "Unable to verify the session." }); }
  };
}

export function createApp(
  databaseHealthCheck: DatabaseHealthCheck = checkDatabaseConnection,
  complaints: ComplaintRepository = new PostgresComplaintRepository(),
  authConfig: DemoAuthConfig | null = demoAuthConfigFromEnvironment(),
  users: UserRepository = new PostgresUserRepository()
) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_request, response) => response.status(200).json({ status: "ok" }));
  app.get("/api/health/db", async (_request, response) => {
    let available = false;
    try { available = await databaseHealthCheck(); } catch { available = false; }
    response.status(available ? 200 : 503).json(available
      ? { status: "ok", database: "connected" }
      : { status: "unavailable", database: "disconnected" });
  });

  const authLimiter = createRateLimiter(10, 15 * 60 * 1000);
  app.post("/api/auth/register", authLimiter, async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    if (!authConfig) { response.status(503).json({ error: "Authentication is not configured." }); return; }
    const parsed = registerRequestSchema.safeParse(request.body);
    if (!parsed.success || Buffer.byteLength(parsed.data?.password ?? "", "utf8") > 72) {
      response.status(400).json({ error: "Invalid registration details. Use a 3–30 character username and a password of at least 4 characters." });
      return;
    }
    try {
      const passwordHash = await hash(parsed.data.password, 12);
      const user = await users.create(parsed.data.username, passwordHash);
      response.status(201).json({ registered: true, username: user.username });
    } catch (error) {
      if ((error as { code?: string }).code === "23505") { response.status(409).json({ error: "That username is already taken." }); return; }
      response.status(500).json({ error: "Unable to create the account." });
    }
  });

  app.post("/api/auth/login", authLimiter, async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    if (!authConfig) { response.status(503).json({ error: "Authentication is not configured." }); return; }
    const parsed = loginRequestSchema.safeParse(request.body);
    if (!parsed.success || Buffer.byteLength(parsed.data?.password ?? "", "utf8") > 72) { response.status(400).json({ error: "Invalid login details." }); return; }
    try {
      const user = await users.getByUsername(parsed.data.username.toLowerCase());
      if (!user || !(await compare(parsed.data.password, user.passwordHash))) {
        response.status(401).json({ error: "Invalid username or password." }); return;
      }
      response.setHeader("Set-Cookie", sessionCookie(createDemoSessionToken(authConfig, user), authConfig));
      response.status(200).json({ authenticated: true, id: user.id, username: user.username });
    } catch { response.status(500).json({ error: "Unable to sign in." }); }
  });

  app.post("/api/auth/logout", (_request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Set-Cookie", clearedSessionCookie({ secureCookie: authConfig?.secureCookie ?? process.env.NODE_ENV === "production" }));
    response.status(200).json({ authenticated: false });
  });

  app.get("/api/auth/me", async (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    if (!authConfig) { response.status(503).json({ error: "Authentication is not configured." }); return; }
    const identity = readSessionIdentity(readDemoSessionCookie(request.headers.cookie), authConfig);
    if (!identity) { response.status(401).json({ authenticated: false }); return; }
    try {
      const user = await users.getById(identity.id);
      if (!user || identity.username !== user.username) { response.status(401).json({ authenticated: false }); return; }
      response.status(200).json({ authenticated: true, id: user.id, username: user.username });
    } catch { response.status(500).json({ error: "Unable to verify the session." }); }
  });

  app.use("/api/complaints", authenticationRequired(authConfig, users));
  app.post("/api/complaints", async (request, response) => {
    const parsed = complaintReportSchema.safeParse(request.body);
    if (!parsed.success) { response.status(400).json({ error: "Invalid complaint report." }); return; }
    try {
      const report = await complaints.createWithinLimit(request.authUser!.id, parsed.data);
      response.status(201).json(report);
    } catch (error) {
      if (error instanceof ComplaintLimitExceededError) {
        response.status(409).json({ code: "COMPLAINT_LIMIT", error: COMPLAINT_LIMIT_MESSAGE }); return;
      }
      if ((error as { code?: string }).code === "23505") { response.status(409).json({ error: "A complaint with this reference ID already exists." }); return; }
      response.status(500).json({ error: "Unable to create complaint." });
    }
  });
  app.get("/api/complaints", async (request, response) => {
    try { response.status(200).json(await complaints.list(request.authUser!.id)); }
    catch { response.status(500).json({ error: "Unable to retrieve complaints." }); }
  });
  app.get("/api/complaints/:referenceId", async (request, response) => {
    const reference = complaintReportSchema.shape.referenceId.safeParse(request.params.referenceId);
    if (!reference.success) { response.status(400).json({ error: "Invalid complaint reference ID." }); return; }
    try {
      const report = await complaints.get(request.authUser!.id, reference.data);
      if (!report) { response.status(404).json({ error: "Complaint not found." }); return; }
      response.status(200).json(report);
    } catch { response.status(500).json({ error: "Unable to retrieve complaint." }); }
  });
  app.put("/api/complaints/:referenceId", async (request, response) => {
    const reference = complaintReportSchema.shape.referenceId.safeParse(request.params.referenceId);
    const parsed = complaintReportSchema.safeParse(request.body);
    if (!reference.success) { response.status(400).json({ error: "Invalid complaint reference ID." }); return; }
    if (!parsed.success || parsed.data.referenceId !== reference.data) { response.status(400).json({ error: "Invalid complaint report." }); return; }
    try {
      const report = await complaints.update(request.authUser!.id, reference.data, parsed.data);
      if (!report) { response.status(404).json({ error: "Complaint not found." }); return; }
      response.status(200).json(report);
    } catch { response.status(500).json({ error: "Unable to update complaint." }); }
  });
  app.delete("/api/complaints/:referenceId", async (request, response) => {
    const reference = complaintReportSchema.shape.referenceId.safeParse(request.params.referenceId);
    if (!reference.success) { response.status(400).json({ error: "Invalid complaint reference ID." }); return; }
    try {
      const deleted = await complaints.delete(request.authUser!.id, reference.data);
      if (!deleted) { response.status(404).json({ error: "Complaint not found." }); return; }
      response.status(204).end();
    } catch { response.status(500).json({ error: "Unable to delete complaint." }); }
  });

  const safeErrorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    const parserError = error as { status?: number; type?: string };
    if (parserError.type === "entity.parse.failed" || parserError.status === 400) { response.status(400).json({ error: "Invalid JSON request body." }); return; }
    if (parserError.status === 413) { response.status(413).json({ error: "Request body is too large." }); return; }
    response.status(500).json({ error: "Internal server error" });
  };
  app.use(safeErrorHandler);
  return app;
}

export const app = createApp();
