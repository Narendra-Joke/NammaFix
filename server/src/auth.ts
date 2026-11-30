import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const DEMO_SESSION_COOKIE = "nammafix_demo_session";
export const DEMO_SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

export interface DemoAuthEnvironment {
  SESSION_SECRET?: string;
  NODE_ENV?: string;
}

export interface DemoAuthConfig {
  sessionSecret: string;
  secureCookie: boolean;
}

export interface SessionIdentity { id: number; username: string; }
interface SessionClaims extends SessionIdentity { exp: number; nonce: string; }

export function demoAuthConfigFromEnvironment(environment: DemoAuthEnvironment = process.env): DemoAuthConfig | null {
  const sessionSecret = environment.SESSION_SECRET;
  if (!sessionSecret || Buffer.byteLength(sessionSecret, "utf8") < 32) return null;
  return {
    sessionSecret,
    secureCookie: environment.NODE_ENV === "production"
  };
}

function signature(payload: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest();
}

export function createDemoSessionToken(config: DemoAuthConfig, identity: SessionIdentity, nowMilliseconds = Date.now()): string {
  const claims: SessionClaims = {
    ...identity,
    exp: Math.floor(nowMilliseconds / 1000) + DEMO_SESSION_MAX_AGE_SECONDS,
    nonce: randomBytes(16).toString("base64url")
  };
  const payload = Buffer.from(JSON.stringify(claims), "utf8").toString("base64url");
  return `${payload}.${signature(payload, config.sessionSecret).toString("base64url")}`;
}

export function readSessionIdentity(token: string | undefined, config: DemoAuthConfig, nowMilliseconds = Date.now()): SessionIdentity | null {
  if (!token || token.length > 2048) return null;
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  try {
    const actual = Buffer.from(parts[1], "base64url");
    const expected = signature(parts[0], config.sessionSecret);
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const claims = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8")) as Partial<SessionClaims>;
    if (!Number.isSafeInteger(claims.id) || (claims.id ?? 0) < 1 || typeof claims.username !== "string"
      || !/^[a-z0-9_]{3,30}$/.test(claims.username) || typeof claims.exp !== "number"
      || claims.exp <= Math.floor(nowMilliseconds / 1000) || typeof claims.nonce !== "string" || claims.nonce.length < 16) return null;
    return { id: claims.id!, username: claims.username };
  } catch { return null; }
}

export function isValidDemoSession(token: string | undefined, config: DemoAuthConfig, nowMilliseconds = Date.now()): boolean {
  return readSessionIdentity(token, config, nowMilliseconds) !== null;
}

export function readDemoSessionCookie(cookieHeader: string | undefined): string | undefined {
  if (!cookieHeader) return undefined;
  const values = cookieHeader.split(";").flatMap((part) => {
    const separator = part.indexOf("=");
    return separator >= 0 && part.slice(0, separator).trim() === DEMO_SESSION_COOKIE ? [part.slice(separator + 1).trim()] : [];
  });
  return values.length === 1 ? values[0] : undefined;
}

export function sessionCookie(token: string, config: Pick<DemoAuthConfig, "secureCookie">): string {
  return `${DEMO_SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${DEMO_SESSION_MAX_AGE_SECONDS}${config.secureCookie ? "; Secure" : ""}`;
}

export function clearedSessionCookie(config: Pick<DemoAuthConfig, "secureCookie">): string {
  return `${DEMO_SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${config.secureCookie ? "; Secure" : ""}`;
}
