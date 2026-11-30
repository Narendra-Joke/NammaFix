import { authSessionSchema, registrationResponseSchema, type AuthSession } from "@nammafix/shared";

export type AuthErrorCode = "credentials" | "network" | "unavailable" | "invalid-response" | "logout" | "username-taken" | "rate-limited" | "registration";

export type { AuthSession } from "@nammafix/shared";

export class AuthClientError extends Error {
  constructor(readonly code: AuthErrorCode) {
    super(code);
    this.name = "AuthClientError";
  }
}
type FetchLike = typeof fetch;

async function readJson(response: Response): Promise<unknown> {
  try {
    return await response.json() as unknown;
  } catch {
    throw new AuthClientError("invalid-response");
  }
}

function serverErrorCode(status: number): AuthErrorCode {
  return status >= 500 ? "unavailable" : "invalid-response";
}

function errorForStatus(status: number, registration = false): AuthErrorCode {
  if (status === 409) return "username-taken";
  if (status === 429) return "rate-limited";
  return status >= 500 ? "unavailable" : registration ? "registration" : "invalid-response";
}

export function createAuthClient(fetcher: FetchLike = fetch) {
  return {
    async currentSession(): Promise<AuthSession | null> {
      let response: Response;
      try {
        response = await fetcher("/api/auth/me", { method: "GET", credentials: "include" });
      } catch {
        throw new AuthClientError("network");
      }
      if (response.status === 401) return null;
      if (!response.ok) throw new AuthClientError(serverErrorCode(response.status));
      const body = await readJson(response);
      const parsed = authSessionSchema.safeParse(body);
      if (!parsed.success) throw new AuthClientError("invalid-response");
      return { id: parsed.data.id, username: parsed.data.username };
    },

    async login(username: string, password: string): Promise<AuthSession> {
      let response: Response;
      try {
        response = await fetcher("/api/auth/login", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password })
        });
      } catch {
        throw new AuthClientError("network");
      }
      if (response.status === 401) throw new AuthClientError("credentials");
      if (!response.ok) throw new AuthClientError(serverErrorCode(response.status));
      const body = await readJson(response);
      const parsed = authSessionSchema.safeParse(body);
      if (!parsed.success) throw new AuthClientError("invalid-response");
      return { id: parsed.data.id, username: parsed.data.username };
    },

    async register(username: string, password: string, confirmPassword: string): Promise<void> {
      let response: Response;
      try {
        response = await fetcher("/api/auth/register", {
          method: "POST", credentials: "include", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ username, password, confirmPassword })
        });
      } catch { throw new AuthClientError("network"); }
      if (response.status === 409 || response.status === 429 || response.status >= 500) throw new AuthClientError(errorForStatus(response.status, true));
      if (!response.ok) throw new AuthClientError("registration");
      const body = await readJson(response);
      const parsed = registrationResponseSchema.safeParse(body);
      if (!parsed.success || parsed.data.username !== username.trim().toLowerCase()) {
        throw new AuthClientError("invalid-response");
      }
    },

    async logout(): Promise<void> {
      let response: Response;
      try {
        response = await fetcher("/api/auth/logout", { method: "POST", credentials: "include" });
      } catch {
        throw new AuthClientError("network");
      }
      if (!response.ok) throw new AuthClientError(response.status >= 500 ? "unavailable" : "logout");
      const body = await readJson(response);
      if (!body || typeof body !== "object" || (body as { authenticated?: unknown }).authenticated !== false) {
        throw new AuthClientError("invalid-response");
      }
    }
  };
}
