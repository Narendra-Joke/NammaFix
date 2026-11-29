import express, { type ErrorRequestHandler, type RequestHandler } from "express";
import { complaintReportSchema } from "@nammafix/shared";
import { checkDatabaseConnection } from "./db.js";
import { PostgresComplaintRepository, type ComplaintRepository } from "./complaintRepository.js";
import {
  clearedSessionCookie,
  credentialsMatch,
  createDemoSessionToken,
  demoAuthConfigFromEnvironment,
  isValidDemoSession,
  readDemoSessionCookie,
  sessionCookie,
  type DemoAuthConfig
} from "./auth.js";

export type DatabaseHealthCheck = () => Promise<boolean>;

function parseLoginBody(body: unknown): { username: string; password: string } | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const candidate = body as Record<string, unknown>;
  if (Object.keys(candidate).some((key) => key !== "username" && key !== "password")) return null;
  if (typeof candidate.username !== "string" || candidate.username.length < 1 || candidate.username.length > 128) return null;
  if (typeof candidate.password !== "string" || candidate.password.length < 1 || candidate.password.length > 1024) return null;
  return { username: candidate.username, password: candidate.password };
}

function authenticationRequired(config: DemoAuthConfig | null): RequestHandler {
  return (request, response, next) => {
    if (!config) {
      response.status(503).json({ error: "Authentication is not configured." });
      return;
    }
    const token = readDemoSessionCookie(request.headers.cookie);
    if (!isValidDemoSession(token, config)) {
      response.status(401).json({ error: "Authentication required." });
      return;
    }
    next();
  };
}

export function createApp(
  databaseHealthCheck: DatabaseHealthCheck = checkDatabaseConnection,
  complaints: ComplaintRepository = new PostgresComplaintRepository(),
  authConfig: DemoAuthConfig | null = demoAuthConfigFromEnvironment()
) {
  const app = express();
  app.disable("x-powered-by");
  app.use(express.json({ limit: "64kb" }));

  app.get("/api/health", (_request, response) => {
    response.status(200).json({ status: "ok" });
  });

  app.get("/api/health/db", async (_request, response) => {
    let available = false;
    try {
      available = await databaseHealthCheck();
    } catch {
      available = false;
    }
    if (available) {
      response.status(200).json({ status: "ok", database: "connected" });
      return;
    }
    response.status(503).json({ status: "unavailable", database: "disconnected" });
  });

  app.post("/api/auth/login", (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    if (!authConfig) {
      response.status(503).json({ error: "Authentication is not configured." });
      return;
    }
    const credentials = parseLoginBody(request.body);
    if (!credentials || !credentialsMatch(credentials.username, credentials.password, authConfig)) {
      response.status(401).json({ error: "Invalid username or password." });
      return;
    }
    const token = createDemoSessionToken(authConfig);
    response.setHeader("Set-Cookie", sessionCookie(token, authConfig));
    response.status(200).json({ authenticated: true, username: authConfig.username });
  });

  app.post("/api/auth/logout", (_request, response) => {
    response.setHeader("Cache-Control", "no-store");
    response.setHeader("Set-Cookie", clearedSessionCookie({ secureCookie: process.env.NODE_ENV === "production" }));
    response.status(200).json({ authenticated: false });
  });

  app.get("/api/auth/me", (request, response) => {
    response.setHeader("Cache-Control", "no-store");
    if (!authConfig) {
      response.status(503).json({ error: "Authentication is not configured." });
      return;
    }
    const token = readDemoSessionCookie(request.headers.cookie);
    if (!isValidDemoSession(token, authConfig)) {
      response.status(401).json({ authenticated: false });
      return;
    }
    response.status(200).json({ authenticated: true, username: authConfig.username });
  });

  app.use("/api/complaints", authenticationRequired(authConfig));

  app.post("/api/complaints", async (request, response) => {
    const parsed = complaintReportSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: "Invalid complaint report." });
      return;
    }
    try {
      const report = await complaints.create(parsed.data);
      response.status(201).json(report);
    } catch (error) {
      if ((error as { code?: string }).code === "23505") {
        response.status(409).json({ error: "A complaint with this reference ID already exists." });
        return;
      }
      response.status(500).json({ error: "Unable to create complaint." });
    }
  });

  app.get("/api/complaints", async (_request, response) => {
    try {
      response.status(200).json(await complaints.list());
    } catch {
      response.status(500).json({ error: "Unable to retrieve complaints." });
    }
  });

  app.get("/api/complaints/:referenceId", async (request, response) => {
    const reference = complaintReportSchema.shape.referenceId.safeParse(request.params.referenceId);
    if (!reference.success) {
      response.status(400).json({ error: "Invalid complaint reference ID." });
      return;
    }
    try {
      const report = await complaints.get(reference.data);
      if (!report) {
        response.status(404).json({ error: "Complaint not found." });
        return;
      }
      response.status(200).json(report);
    } catch {
      response.status(500).json({ error: "Unable to retrieve complaint." });
    }
  });

  app.put("/api/complaints/:referenceId", async (request, response) => {
    const reference = complaintReportSchema.shape.referenceId.safeParse(request.params.referenceId);
    if (!reference.success) {
      response.status(400).json({ error: "Invalid complaint reference ID." });
      return;
    }
    const parsed = complaintReportSchema.safeParse(request.body);
    if (!parsed.success || parsed.data.referenceId !== reference.data) {
      response.status(400).json({ error: "Invalid complaint report." });
      return;
    }
    try {
      const report = await complaints.update(reference.data, parsed.data);
      if (!report) {
        response.status(404).json({ error: "Complaint not found." });
        return;
      }
      response.status(200).json(report);
    } catch {
      response.status(500).json({ error: "Unable to update complaint." });
    }
  });

  app.delete("/api/complaints/:referenceId", async (request, response) => {
    const reference = complaintReportSchema.shape.referenceId.safeParse(request.params.referenceId);
    if (!reference.success) {
      response.status(400).json({ error: "Invalid complaint reference ID." });
      return;
    }
    try {
      const deleted = await complaints.delete(reference.data);
      if (!deleted) {
        response.status(404).json({ error: "Complaint not found." });
        return;
      }
      response.status(204).end();
    } catch {
      response.status(500).json({ error: "Unable to delete complaint." });
    }
  });

  const safeErrorHandler: ErrorRequestHandler = (error, _request, response, _next) => {
    const parserError = error as { status?: number; type?: string };
    if (parserError.type === "entity.parse.failed" || parserError.status === 400) {
      response.status(400).json({ error: "Invalid JSON request body." });
      return;
    }
    if (parserError.status === 413) {
      response.status(413).json({ error: "Request body is too large." });
      return;
    }
    response.status(500).json({ error: "Internal server error" });
  };
  app.use(safeErrorHandler);
  return app;
}

export const app = createApp();
