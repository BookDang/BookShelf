import "server-only";

import { randomUUID } from "node:crypto";
import { STATUS_CODES } from "node:http";

import { isRequestId, PROBLEM_CONTENT_TYPE, type ProblemDetails } from "@bookshelf/shared";

import { REQUEST_TIMEOUT_MS } from "./http-core";

// Server-side settings shared by serverHttp and the /api gateway (ADR-0004
// section 2): address, path check, cookie filter, request id, timeout. Never
// imported by browser code.

// Name of the session cookie set by NestJS on sign-in (overview section 9.1)
export const SESSION_COOKIE_NAME = "sid";

// How long Next.js waits for NestJS; the same value as browserHttp
export const UPSTREAM_TIMEOUT_MS = REQUEST_TIMEOUT_MS;

// Same as the JSON body limit of NestJS (body-parser default, 100 KB), so the
// gateway refuses what NestJS would refuse anyway
export const MAX_BODY_BYTES = 100 * 1024;

export function getUpstreamBaseUrl(): string {
  return process.env.API_INTERNAL_URL ?? "http://127.0.0.1:4000";
}

// Only paths that stay under /api/ are forwarded, also once percent-decoded
// (for example "/api/%2e%2e/admin"), so the gateway cannot be turned into a
// request to another path or host
export function isForwardablePath(pathname: string): boolean {
  let decoded: string;
  try {
    decoded = decodeURIComponent(pathname);
  } catch {
    return false;
  }
  return (
    decoded.startsWith("/api/") &&
    !decoded.includes("//") &&
    !decoded.includes("\\") &&
    !decoded.split("/").includes("..")
  );
}

// Only the session cookie leaves Next.js, never the other cookies of the site
export function pickSessionCookie(cookieHeader: string | null): string | null {
  const prefix = `${SESSION_COOKIE_NAME}=`;
  const cookie = cookieHeader
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return cookie ?? null;
}

export function resolveRequestId(value: string | null): string {
  return value && isRequestId(value) ? value : randomUUID();
}

// Errors of the gateway itself use the API error format (api-conventions.md section 5)
export function problemResponse(
  status: number,
  code: string,
  detail: string,
  requestId: string,
): Response {
  const problem: ProblemDetails = {
    type: "about:blank",
    title: STATUS_CODES[status] ?? "Error",
    status,
    detail,
    code,
  };
  return new Response(JSON.stringify(problem), {
    status,
    headers: {
      "Content-Type": PROBLEM_CONTENT_TYPE,
      "Cache-Control": "no-store",
      "X-Request-Id": requestId,
    },
  });
}
