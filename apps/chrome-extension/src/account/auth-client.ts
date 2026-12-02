import { CLIENT_KIND_HEADER, EXTENSION_CLIENT_KIND } from "@promptizer/shared";
import type { AuthErrorBody, AuthFieldErrors, AuthSession, AuthUser } from "@promptizer/shared";

export type AuthClientError =
  | { kind: "invalid_credentials"; message: string }
  | { kind: "unauthenticated"; message: string }
  | { kind: "validation"; message: string; fields: AuthFieldErrors }
  | { kind: "retryable" | "busy"; message: string };

export type AuthClientResult<Value> = { ok: true; value: Value } | { ok: false; error: AuthClientError };

export interface AuthClient {
  signIn(email: string, password: string): Promise<AuthClientResult<AuthSession>>;
  refresh(refreshToken: string): Promise<AuthClientResult<AuthSession>>;
  signOut(accessToken: string): Promise<AuthClientResult<null>>;
  me(accessToken: string): Promise<AuthClientResult<AuthUser>>;
}

const RETRYABLE_ERROR: AuthClientError = {
  kind: "retryable",
  message: "Couldn't reach Promptizer. Check your connection and try again.",
};

const BUSY_ERROR: AuthClientError = {
  kind: "busy",
  message: "Promptizer is busy right now. Wait a moment and try again.",
};

const BUSY_STATUSES = new Set([408, 429]);

export function isTransientAuthFailure(error: AuthClientError): boolean {
  return error.kind === "retryable" || error.kind === "busy";
}

function mapFailure(status: number, body: AuthErrorBody | undefined): AuthClientError {
  switch (body?.code) {
    case "invalid_credentials":
      return { kind: "invalid_credentials", message: body.message };
    case "unauthenticated":
      return { kind: "unauthenticated", message: body.message };
    case "rate_limited":
      return { kind: "busy", message: body.message };
    case "validation_failed":
      return { kind: "validation", message: body.message, fields: body.fields ?? {} };
    default:
      if (status === 401) {
        return { kind: "unauthenticated", message: "Please sign in again." };
      }
      return BUSY_STATUSES.has(status) ? BUSY_ERROR : RETRYABLE_ERROR;
  }
}

async function readErrorBody(response: Response): Promise<AuthErrorBody | undefined> {
  try {
    return (await response.json()) as AuthErrorBody;
  } catch {
    return undefined;
  }
}

export function createAuthClient(apiOrigin: string, fetchImplementation: typeof fetch = fetch): AuthClient {
  async function send<Value>(
    path: string,
    init: RequestInit,
    readValue: (response: Response) => Promise<Value>,
  ): Promise<AuthClientResult<Value>> {
    let response: Response;
    try {
      response = await fetchImplementation(`${apiOrigin}${path}`, { method: "POST", ...init });
    } catch {
      return { ok: false, error: RETRYABLE_ERROR };
    }
    if (!response.ok) {
      return { ok: false, error: mapFailure(response.status, await readErrorBody(response)) };
    }
    try {
      return { ok: true, value: await readValue(response) };
    } catch {
      return { ok: false, error: RETRYABLE_ERROR };
    }
  }

  const readSession = (response: Response) => response.json() as Promise<AuthSession>;
  const clientHeaders = { [CLIENT_KIND_HEADER]: EXTENSION_CLIENT_KIND };
  const jsonHeaders = { "Content-Type": "application/json", ...clientHeaders };
  const bearerHeaders = (accessToken: string) => ({ Authorization: `Bearer ${accessToken}`, ...clientHeaders });

  return {
    signIn: (email, password) =>
      send("/api/auth/sign-in", { headers: jsonHeaders, body: JSON.stringify({ email, password }) }, readSession),
    refresh: (refreshToken) =>
      send("/api/auth/refresh", { headers: jsonHeaders, body: JSON.stringify({ refreshToken }) }, readSession),
    me: (accessToken) =>
      send(
        "/api/auth/me",
        { method: "GET", headers: bearerHeaders(accessToken) },
        (response) => response.json() as Promise<AuthUser>,
      ),
    signOut: (accessToken) => send("/api/auth/sign-out", { headers: bearerHeaders(accessToken) }, async () => null),
  };
}
