import { CLIENT_KIND_HEADER, EXTENSION_CLIENT_KIND } from "@promptizer/shared";
import type { AuthSession } from "@promptizer/shared";

export const ACCESS_COOKIE = "promptizer_access";
const REFRESH_COOKIE = "promptizer_refresh";
const REFRESH_COOKIE_MAX_AGE_SECONDS = 60 * 60 * 24 * 30;
const BEARER_PREFIX = "Bearer ";

const REFRESH_COOKIE_PATH = "/api/auth";

export interface SessionCookie {
  name: string;
  value: string;
  maxAgeSeconds: number;
  path: string;
}

export function sendsCookiesOverHttpsOnly(): boolean {
  return process.env.NODE_ENV === "production";
}

function serializeCookie({ name, value, maxAgeSeconds, path }: SessionCookie): string {
  const attributes = [
    `${name}=${encodeURIComponent(value)}`,
    `Path=${path}`,
    `Max-Age=${maxAgeSeconds}`,
    "HttpOnly",
    "SameSite=Lax",
  ];
  if (sendsCookiesOverHttpsOnly()) {
    attributes.push("Secure");
  }
  return attributes.join("; ");
}

function readCookie(request: Request, name: string): string | undefined {
  const header = request.headers.get("cookie");
  if (!header) {
    return undefined;
  }
  for (const part of header.split(";")) {
    const separatorIndex = part.indexOf("=");
    if (part.slice(0, separatorIndex).trim() === name) {
      return decodeURIComponent(part.slice(separatorIndex + 1).trim());
    }
  }
  return undefined;
}

export function sessionCookiesOf(session: AuthSession): SessionCookie[] {
  const accessMaxAge = Math.max(session.expiresAt - Math.floor(Date.now() / 1000), 0);
  return [
    { name: ACCESS_COOKIE, value: session.accessToken, maxAgeSeconds: accessMaxAge, path: "/" },
    {
      name: REFRESH_COOKIE,
      value: session.refreshToken,
      maxAgeSeconds: REFRESH_COOKIE_MAX_AGE_SECONDS,
      path: REFRESH_COOKIE_PATH,
    },
  ];
}

export function buildSessionCookies(session: AuthSession): string[] {
  return sessionCookiesOf(session).map(serializeCookie);
}

export function buildClearedSessionCookies(): string[] {
  return [
    serializeCookie({ name: ACCESS_COOKIE, value: "", maxAgeSeconds: 0, path: "/" }),
    serializeCookie({ name: REFRESH_COOKIE, value: "", maxAgeSeconds: 0, path: REFRESH_COOKIE_PATH }),
  ];
}

export function readAccessToken(request: Request): string | undefined {
  const authorization = request.headers.get("authorization");
  if (authorization?.startsWith(BEARER_PREFIX)) {
    return authorization.slice(BEARER_PREFIX.length).trim() || undefined;
  }
  return readCookie(request, ACCESS_COOKIE);
}

export function readRefreshTokenCookie(request: Request): string | undefined {
  return readCookie(request, REFRESH_COOKIE);
}

function callerKeepsSessionInCookies(request: Request): boolean {
  return request.headers.get(CLIENT_KIND_HEADER) !== EXTENSION_CLIENT_KIND;
}

export function sessionCookiesFor(request: Request, session: AuthSession): string[] {
  return callerKeepsSessionInCookies(request) ? buildSessionCookies(session) : [];
}

export function clearedSessionCookiesFor(request: Request): string[] {
  return callerKeepsSessionInCookies(request) ? buildClearedSessionCookies() : [];
}
