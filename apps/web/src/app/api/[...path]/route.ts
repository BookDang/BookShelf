import { ERROR_CODE, REQUEST_ID_HEADER } from "@bookshelf/shared";

import {
  getUpstreamBaseUrl,
  isForwardablePath,
  MAX_BODY_BYTES,
  pickSessionCookie,
  problemResponse,
  resolveRequestId,
  UPSTREAM_TIMEOUT_MS,
} from "@/lib/api/upstream.server";

// The only way from the browser to NestJS (ADR-0004 section 2). It forwards the
// request and the answer as they are: no business logic, no access checks, no
// schema checks (browserHttp normalizes errors), only header and cookie
// allowlists, a body limit and a timeout.

const FORWARDED_REQUEST_HEADERS = [
  "content-type",
  "accept",
  "idempotency-key",
  "origin",
  "x-forwarded-for",
  "x-forwarded-proto",
];
const FORWARDED_RESPONSE_HEADERS = [
  "content-type",
  "retry-after",
  "idempotency-replayed",
  "location",
  "cache-control",
];

export async function GET(request: Request): Promise<Response> {
  return forward(request);
}

export async function POST(request: Request): Promise<Response> {
  return forward(request);
}

export async function PATCH(request: Request): Promise<Response> {
  return forward(request);
}

export async function DELETE(request: Request): Promise<Response> {
  return forward(request);
}

// Only GET, POST, PATCH and DELETE reach NestJS (api-conventions.md section 2,
// ADR-0004). Next.js would answer HEAD and OPTIONS itself, so they are refused
// here too.
export function PUT(request: Request): Response {
  return methodNotAllowed(request);
}

export function HEAD(request: Request): Response {
  return methodNotAllowed(request);
}

export function OPTIONS(request: Request): Response {
  return methodNotAllowed(request);
}

function methodNotAllowed(request: Request): Response {
  const requestId = resolveRequestId(request.headers.get(REQUEST_ID_HEADER));
  return problemResponse(
    405,
    ERROR_CODE.REQUEST_REJECTED,
    "Yêu cầu không được chấp nhận",
    requestId,
  );
}

async function forward(request: Request): Promise<Response> {
  const startedAt = performance.now();
  const url = new URL(request.url);
  const requestId = resolveRequestId(request.headers.get(REQUEST_ID_HEADER));
  const response = await forwardOrFail(request, url, requestId);
  // Never the query, cookies, tokens or bodies (NFR-09-02)
  console.info(
    JSON.stringify({
      level: "log",
      timestamp: Date.now(),
      context: "ApiGateway",
      requestId,
      method: request.method,
      path: url.pathname,
      status: response.status,
      durationMs: Math.round(performance.now() - startedAt),
    }),
  );
  return response;
}

async function forwardOrFail(request: Request, url: URL, requestId: string): Promise<Response> {
  if (!isForwardablePath(url.pathname)) {
    return problemResponse(404, ERROR_CODE.NOT_FOUND, "Không tìm thấy dữ liệu yêu cầu", requestId);
  }

  const body = request.body ? await request.arrayBuffer() : undefined;
  if (body && body.byteLength > MAX_BODY_BYTES) {
    return problemResponse(413, ERROR_CODE.PAYLOAD_TOO_LARGE, "Dữ liệu gửi lên quá lớn", requestId);
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${getUpstreamBaseUrl()}${url.pathname}${url.search}`, {
      method: request.method,
      headers: requestHeaders(request, requestId),
      body,
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "TimeoutError") {
      return problemResponse(
        504,
        ERROR_CODE.UPSTREAM_TIMEOUT,
        "Máy chủ phản hồi quá lâu. Vui lòng thử lại sau.",
        requestId,
      );
    }
    return problemResponse(
      502,
      ERROR_CODE.UPSTREAM_UNAVAILABLE,
      "Không kết nối được tới máy chủ. Vui lòng thử lại sau.",
      requestId,
    );
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: responseHeaders(upstream, requestId),
  });
}

function requestHeaders(request: Request, requestId: string): Headers {
  const headers = new Headers();
  for (const name of FORWARDED_REQUEST_HEADERS) {
    const value = request.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  const cookie = pickSessionCookie(request.headers.get("cookie"));
  if (cookie) headers.set("cookie", cookie);
  headers.set(REQUEST_ID_HEADER, requestId);
  return headers;
}

function responseHeaders(upstream: Response, requestId: string): Headers {
  const headers = new Headers();
  for (const name of FORWARDED_RESPONSE_HEADERS) {
    const value = upstream.headers.get(name);
    if (value !== null) headers.set(name, value);
  }
  // Sign-in and sign-out set the session cookie; there can be several
  for (const cookie of upstream.headers.getSetCookie()) {
    headers.append("set-cookie", cookie);
  }
  headers.set(REQUEST_ID_HEADER, upstream.headers.get(REQUEST_ID_HEADER) ?? requestId);
  // Answers depend on the signed-in user (ADR-0004 section 2)
  if (!headers.has("cache-control")) headers.set("cache-control", "no-store");
  return headers;
}
