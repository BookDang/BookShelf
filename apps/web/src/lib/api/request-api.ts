import type { z } from "zod";

import { CLIENT_ERROR_CODE, PROBLEM_CONTENT_TYPE, problemDetailsSchema } from "@bookshelf/shared";

import { ApiError } from "./api-error";

// Core of the shared HTTP client (docs/architecture/api-conventions.md section 11),
// used by api.server.ts and api.client.ts. It never trusts a 2xx on its own: the
// body must match the endpoint schema, otherwise the call fails.

export type ApiRequest<T> = {
  method?: "GET" | "POST" | "PATCH" | "DELETE";
  // Path under the API, starting with /api/
  path: string;
  body?: unknown;
  // Schema of the success body; use z.void() for endpoints answering 204
  schema: z.ZodType<T>;
  // Sent on borrow, return, cancel and transfer (api-conventions.md section 8)
  idempotencyKey?: string;
};

export type Transport = {
  baseUrl: string;
  headers?: Record<string, string>;
  fetch?: typeof fetch;
  // Called on 401 outside /api/auth/*: sends the user to the sign-in page
  onUnauthenticated: () => never;
};

const UNEXPECTED_RESPONSE_DETAIL =
  "Không nhận được phản hồi hợp lệ từ máy chủ. Vui lòng thử lại sau.";
const NETWORK_ERROR_DETAIL =
  "Không kết nối được tới máy chủ. Vui lòng kiểm tra kết nối mạng và thử lại.";

export async function requestApi<T>(request: ApiRequest<T>, transport: Transport): Promise<T> {
  const response = await send(request, transport);

  if (response.status === 401 && !request.path.startsWith("/api/auth/")) {
    transport.onUnauthenticated();
  }
  if (!response.ok) {
    throw await toApiError(response, request.path);
  }
  if (response.status === 204) {
    return undefined as T;
  }

  // Case 3: a 2xx is only accepted when its body is what the endpoint promises
  const body = await readJson(response);
  const parsed = request.schema.safeParse(body);
  if (!parsed.success) {
    throw unexpectedResponse(response.status, request.path, "body does not match the schema");
  }
  return parsed.data;
}

async function send<T>(request: ApiRequest<T>, transport: Transport): Promise<Response> {
  const headers: Record<string, string> = { Accept: "application/json", ...transport.headers };
  if (request.body !== undefined) headers["Content-Type"] = "application/json";
  if (request.idempotencyKey) headers["Idempotency-Key"] = request.idempotencyKey;

  try {
    return await (transport.fetch ?? fetch)(`${transport.baseUrl}${request.path}`, {
      method: request.method ?? "GET",
      headers,
      body: request.body === undefined ? undefined : JSON.stringify(request.body),
      credentials: "same-origin",
      // Data depends on the signed-in user, so it is never cached (overview 6.5)
      cache: "no-store",
    });
  } catch {
    throw new ApiError(0, CLIENT_ERROR_CODE.NETWORK_ERROR, NETWORK_ERROR_DETAIL);
  }
}

async function toApiError(response: Response, path: string): Promise<ApiError> {
  const isProblem = response.headers.get("content-type")?.startsWith(PROBLEM_CONTENT_TYPE);
  if (isProblem) {
    const problem = problemDetailsSchema.safeParse(await readJson(response));
    if (problem.success) {
      const { status, code, detail, errors } = problem.data;
      return new ApiError(status, code, detail, errors);
    }
  }
  // For example a 502 page from nginx
  return unexpectedResponse(response.status, path, "error is not application/problem+json");
}

async function readJson(response: Response): Promise<unknown> {
  try {
    return (await response.json()) as unknown;
  } catch {
    return undefined;
  }
}

function unexpectedResponse(status: number, path: string, reason: string): ApiError {
  console.error(`Unexpected API response: ${status} ${path} (${reason})`);
  return new ApiError(status, CLIENT_ERROR_CODE.UNEXPECTED_RESPONSE, UNEXPECTED_RESPONSE_DETAIL);
}
