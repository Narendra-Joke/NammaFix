import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const DEMO_SESSION_COOKIE = "nammafix_demo_session";
export const DEMO_SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

export interface DemoAuthEnvironment {
  DEMO_USERNAME?: string;
  DEMO_PASSWORD?: string;
  SESSION_SECRET?: string;
  NODE_ENV?: string;
}

export interface DemoAuthConfig {
  username: string;
  password: string;
  sessionSecret: string;
  secureCookie: boolean;
}

interface SessionClaims {
  sub: string;
  exp: number;
  nonce: string;
}

export function demoAuthConfigFromEnvironment(environment: DemoAuthEnvironment = process.env): DemoAuthConfig | null {
  const username = environment.DEMO_USERNAME?.trim();
  const password = environment.DEMO_PASSWORD;
  const sessionSecret = environment.SESSION_SECRET;
  if (!username || !password || !sessionSecret || Buffer.byteLength(sessionSecret, "utf8") < 32) return null;
  return {
    username,
    password,
    sessionSecret,
    secureCookie: environment.NODE_ENV === "production"
  };
}

function signature(payload: string, secret: string): Buffer {
  return createHmac("sha256", secret).update(payload).digest();
}

export function createDemoSessionToken(config: DemoAuthConfig, nowMilliseconds = Date.now()): string {
  const claims: SessionClaims = {
    sub: config.username,
    exp: Math.floor(nowMilliseconds / 1000) + DEMO_SESSION_MAX_AGE_SECONDS,
    nonce: randomBytes(16).toString("base64url")
  };
  const payload = Buffer.from(JSON.stringify(claims), "utf8").toString("base64url");
  const signed = signature(payload, config.sessionSecret).toString("base64url");
  return `${payload}.${signed}`;
}

export function isValidDemoSession(token: string | undefined, config: DemoAuthConfig, nowMilliseconds = Date.now()): boolean {
  if (!token || token.length > 2048) return false;
  const parts = token.split(".");
  if (parts.length !== 2 || !parts[0] || !parts[1]) return false;

  let receivedSignature: Buffer;
  let claims: unknown;
  try {
    receivedSignature = Buffer.from(parts[1]!, "base64url");
    claims = JSON.parse(Buffer.from(parts[0]!, "base64url").toString("utf8")) as unknown;
  } catch {
    return false;
  }
  const expectedSignature = signature(parts[0]!, config.sessionSecret);
  if (receivedSignature.length !== expectedSignature.length || !timingSafeEqual(receivedSignature, expectedSignature)) return false;
  if (!claims || typeof claims !== "object") return false;
  const session = claims as Partial<SessionClaims>;
  return session.sub === config.username
    && typeof session.exp === "number"
    && session.exp > Math.floor(nowMilliseconds / 1000)
    && typeof session.nonce === "string"
    && session.nonce.length >= 16;
}

function constantTimeStringMatch(candidate: string, expected: string): boolean {
  const candidateHash = createHash("sha256").update(candidate, "utf8").digest();
  const expectedHash = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(candidateHash, expectedHash);
}

export function credentialsMatch(username: string, password: string, config: DemoAuthConfig): boolean {
  const usernameMatches = constantTimeStringMatch(username, config.username);
  const passwordMatches = constantTimeStringMatch(password, config.password);
  return usernameMatches && passwordMatches;
}

export function readDemoSessionCookie(cookieHeader: string | undefined): string | undefined {
  if (!cookieHeader) return undefined;
  const values = cookieHeader.split(";").flatMap((part) => {
    const separator = part.indexOf("=");
    if (separator < 0 || part.slice(0, separator).trim() !== DEMO_SESSION_COOKIE) return [];
    return [part.slice(separator + 1).trim()];
  });
  return values.length === 1 ? values[0] : undefined;
}

export function sessionCookie(token: string, config: Pick<DemoAuthConfig, "secureCookie">): string {
  const secure = config.secureCookie ? "; Secure" : "";
  return `${DEMO_SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${DEMO_SESSION_MAX_AGE_SECONDS}${secure}`;
}

export function clearedSessionCookie(config: Pick<DemoAuthConfig, "secureCookie">): string {
  const secure = config.secureCookie ? "; Secure" : "";
  return `${DEMO_SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Strict; Max-Age=0; Expires=Thu, 01 Jan 1970 00:00:00 GMT${secure}`;
}
