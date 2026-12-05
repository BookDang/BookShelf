import type { z } from "zod";

import {
  CLIENT_ERROR_CODE,
  PROBLEM_CONTENT_TYPE,
  problemDetailsSchema,
  REQUEST_ID_HEADER,
} from "@bookshelf/shared";

import { ApiError, isSessionExpired } from "./api-error";

// The core shared by both HTTP clients (ADR-0003 section 3, which calls this
// file http-client.ts): a call returns data that matched the endpoint schema,
// or throws an ApiError. serverHttp and browserHttp only differ in the options
// they pass to createHttpClient. A path outside /api/ is a programming mistake
// and throws a TypeError before anything is sent.

export type HttpRequest<T> = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  // Path under the API, starting with /api/
  path: string;
  body?: unknown;
  // Schema of the success body; use z.void() for endpoints answering 204
  schema: z.ZodType<T>;
  // Sent on borrow, return, cancel and transfer (api-conventions.md section 8)
  idempotencyKey?: string;
  // Lets TanStack Query cancel the call when the user moves on
  signal?: AbortSignal;
};

export type HttpClient = {
  request<T>(request: HttpRequest<T>): Promise<T>;
};

// Used by both clients and by the Next.js gateway (ADR-0004)
export const REQUEST_TIMEOUT_MS = 30_000;

export type HttpClientOptions = {
  baseUrl: string;
  // Headers added to every call, e.g. the session cookie on the server
  getHeaders?: () => Promise<Record<string, string>>;
  fetch?: typeof fetch;
  timeoutMs?: number;
  // Server only: while rendering, a 401 can only be answered by redirecting
  // (ADR-0003 section 5). Not called for /api/auth/*, whose 401 the screen shows.
  onUnauthenticated?: (error: ApiError) => Promise<never>;
};

// Technical descriptions for logs only. This layer writes no text for users
// (ADR-0003 section 2): the UI picks the Vietnamese sentence from the code
// (api-conventions.md section 11.5).
const MESSAGES = {
  unexpected: "Unexpected response from the API",
  network: "The API could not be reached",
  timeout: "The API did not answer in time",
  cancelled: "The request was cancelled",
};

export function createHttpClient(options: HttpClientOptions): HttpClient {
  return {
    async request<T>(request: HttpRequest<T>): Promise<T> {
      assertApiPath(request.path);
      const timeout = AbortSignal.timeout(options.timeoutMs ?? REQUEST_TIMEOUT_MS);
      const signal = request.signal ? AbortSignal.any([request.signal, timeout]) : timeout;
      const aborted = () => abortError(request.path, request.signal, timeout);

      const response = await send(request, options, signal, aborted);
      const requestId = response.headers.get(REQUEST_ID_HEADER);

      if (!response.ok) {
        const error = await toHttpError(request.path, response, requestId, aborted);
        if (options.onUnauthenticated && isSessionExpired(error)) {
          await options.onUnauthenticated(error);
        }
        throw error;
      }
      if (response.status === 204) {
        return undefined as T;
      }

      // A 2xx is only accepted when its body is what the endpoint promises
      const parsed = request.schema.safeParse(await readJson(response, aborted));
      if (!parsed.success) {
        logUnexpected(response.status, request.path, "body does not match the schema");
        throw new ApiError({
          kind: "invalid_response",
          code: CLIENT_ERROR_CODE.UNEXPECTED_RESPONSE,
          message: MESSAGES.unexpected,
          requestId,
          path: request.path,
          cause: parsed.error,
        });
      }
      return parsed.data;
    },
  };
}

// The base URL is fixed, so a path under /api/ can never reach another host
function assertApiPath(path: string): void {
  if (!path.startsWith("/api/") || path.includes("//") || path.includes("\\")) {
    throw new TypeError(`API paths must start with /api/: ${path}`);
  }
}

async function send<T>(
  request: HttpRequest<T>,
  options: HttpClientOptions,
  signal: AbortSignal,
  aborted: () => ApiError | undefined,
): Promise<Response> {
  const headers: Record<string, string> = {
    Accept: "application/json",
    ...(await options.getHeaders?.()),
  };
  if (request.body !== undefined) headers["Content-Type"] = "application/json";
  if (request.idempotencyKey) headers["Idempotency-Key"] = request.idempotencyKey;

  try {
    return await (options.fetch ?? fetch)(`${options.baseUrl}${request.path}`, {
      method: request.method ?? "GET",
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      credentials: "same-origin",
      // Data depends on the signed-in user, so it is never cached (ADR-0003 section 7)
      cache: "no-store",
      signal,
    });
  } catch (cause) {
    throw (
      aborted() ??
      new ApiError({
        kind: "network",
        code: CLIENT_ERROR_CODE.NETWORK_ERROR,
        message: MESSAGES.network,
        path: request.path,
        cause,
      })
    );
  }
}

// A cancel by the caller wins over the timeout: TanStack Query ignores it
function abortError(
  path: string,
  callerSignal: AbortSignal | undefined,
  timeout: AbortSignal,
): ApiError | undefined {
  if (callerSignal?.aborted) {
    return new ApiError({
      kind: "cancelled",
      code: CLIENT_ERROR_CODE.REQUEST_CANCELLED,
      message: MESSAGES.cancelled,
      path,
      cause: callerSignal.reason,
    });
  }
  if (timeout.aborted) {
    return new ApiError({
      kind: "timeout",
      code: CLIENT_ERROR_CODE.TIMEOUT,
      message: MESSAGES.timeout,
      path,
      cause: timeout.reason,
    });
  }
  return undefined;
}

async function toHttpError(
  path: string,
  response: Response,
  requestId: string | null,
  aborted: () => ApiError | undefined,
): Promise<ApiError> {
  if (response.headers.get("content-type")?.startsWith(PROBLEM_CONTENT_TYPE)) {
    const problem = problemDetailsSchema.safeParse(await readJson(response, aborted));
    if (problem.success) {
      const { code, detail, errors } = problem.data;
      return new ApiError({
        kind: "http",
        status: response.status,
        code,
        message: detail,
        fieldErrors: errors,
        requestId,
        path,
      });
    }
  }
  // For example an HTML 502 page from nginx while Next.js restarts. The real
  // status is kept so a 5xx is still retried (api-conventions.md section 11.3).
  logUnexpected(response.status, response.url, "error is not application/problem+json");
  return new ApiError({
    kind: "http",
    status: response.status,
    code: CLIENT_ERROR_CODE.UNEXPECTED_RESPONSE,
    message: MESSAGES.unexpected,
    requestId,
    path,
  });
}

async function readJson(response: Response, aborted: () => ApiError | undefined): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    const error = aborted();
    if (error) throw error;
    // Not JSON: the schema check then reports an unexpected response
    return undefined;
  }
}

function logUnexpected(status: number, path: string, reason: string): void {
  console.error(`Unexpected API response: ${status} ${path} (${reason})`);
}
