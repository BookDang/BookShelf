import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { checkResultSchema } from "@bookshelf/shared";

import { ApiError } from "./api-error";
import { createHttpClient, type HttpClientOptions } from "./http-core";

const memberSchema = z.object({ id: z.int(), fullName: z.string() });
const REQUEST_ID = "0b8f6a2e-1d5c-4f7a-9a36-2a4d1f0c9e11";

function jsonResponse(status: number, body: unknown, contentType = "application/json"): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": contentType, "x-request-id": REQUEST_ID },
  });
}

function problem(status: number, code: string, detail: string, errors?: unknown[]): Response {
  return jsonResponse(
    status,
    { type: "about:blank", title: "x", status, detail, code, ...(errors ? { errors } : {}) },
    "application/problem+json",
  );
}

function clientReturning(response: Response | Error, options: Partial<HttpClientOptions> = {}) {
  const fetchMock = vi.fn<typeof fetch>(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  );
  return {
    client: createHttpClient({ baseUrl: "http://api", fetch: fetchMock, ...options }),
    fetchMock,
  };
}

// A fetch that only ends when its signal is aborted, like a server that hangs
function hangingFetch() {
  return vi.fn<typeof fetch>(
    (_url, init) =>
      new Promise((_resolve, reject) => {
        // Like fetch: rejects with an AbortError once the signal is aborted,
        // right away if it already was
        const abort = () => reject(new DOMException("The operation was aborted.", "AbortError"));
        if (init?.signal?.aborted) abort();
        init?.signal?.addEventListener("abort", abort);
      }),
  );
}

async function failure(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise;
  } catch (error) {
    expect(error).toBeInstanceOf(ApiError);
    return error as ApiError;
  }
  throw new Error("expected the call to fail");
}

describe("createHttpClient", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns typed data for a 2xx that matches the schema", async () => {
    const { client } = clientReturning(jsonResponse(200, { id: 1, fullName: "An" }));
    await expect(client.request({ path: "/api/members/1", schema: memberSchema })).resolves.toEqual(
      { id: 1, fullName: "An" },
    );
  });

  it("reads a 'not eligible' answer as data, not as an error", async () => {
    const answer = { eligible: false, reasons: [{ code: "MEMBER_NOT_ACTIVE", message: "…" }] };
    const { client } = clientReturning(jsonResponse(200, answer));
    await expect(
      client.request({ path: "/api/x/check", schema: checkResultSchema }),
    ).resolves.toEqual(answer);
  });

  it("turns a problem response into an http ApiError with field errors and request id", async () => {
    const errors = [{ field: "email", code: "INVALID_FORMAT", message: "Email sai" }];
    const { client } = clientReturning(
      problem(400, "VALIDATION_FAILED", "Dữ liệu không hợp lệ", errors),
    );
    const error = await failure(
      client.request({ method: "POST", path: "/api/members", schema: memberSchema }),
    );
    expect(error).toMatchObject({
      kind: "http",
      status: 400,
      code: "VALIDATION_FAILED",
      message: "Dữ liệu không hợp lệ",
      fieldErrors: errors,
      requestId: REQUEST_ID,
      path: "/api/members",
    });
  });

  describe("does not trust a 2xx on its own", () => {
    it.each([
      ["an HTML page", new Response("<html>502 Bad Gateway</html>", { status: 200 })],
      ["an error object sent with 200", jsonResponse(200, { success: false, error: "x" })],
      ["a body of the wrong shape", jsonResponse(200, { id: "1" })],
    ])("rejects %s as invalid_response", async (_, response) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { client } = clientReturning(response);
      const error = await failure(client.request({ path: "/api/members/1", schema: memberSchema }));
      expect(error).toMatchObject({
        kind: "invalid_response",
        status: null,
        code: "UNEXPECTED_RESPONSE",
        path: "/api/members/1",
      });
    });
  });

  it("keeps the real status of an error that is not a problem response, e.g. 502 from nginx", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { client } = clientReturning(new Response("<html>Bad Gateway</html>", { status: 502 }));
    const error = await failure(client.request({ path: "/api/members", schema: memberSchema }));
    expect(error).toMatchObject({
      kind: "http",
      status: 502,
      code: "UNEXPECTED_RESPONSE",
      path: "/api/members",
    });
  });

  it("reports a network failure as kind network", async () => {
    const { client } = clientReturning(new TypeError("fetch failed"));
    const error = await failure(client.request({ path: "/api/members", schema: memberSchema }));
    expect(error).toMatchObject({
      kind: "network",
      status: null,
      code: "NETWORK_ERROR",
      path: "/api/members",
    });
    expect(error.cause).toBeInstanceOf(TypeError);
  });

  it("reports a server that does not answer in time as kind timeout", async () => {
    const client = createHttpClient({
      baseUrl: "http://api",
      fetch: hangingFetch(),
      timeoutMs: 10,
    });
    const error = await failure(client.request({ path: "/api/members", schema: memberSchema }));
    expect(error).toMatchObject({
      kind: "timeout",
      status: null,
      code: "TIMEOUT",
      path: "/api/members",
    });
  });

  it("reports a call cancelled by the caller as kind cancelled", async () => {
    const client = createHttpClient({ baseUrl: "http://api", fetch: hangingFetch() });
    const controller = new AbortController();
    const pending = client.request({
      path: "/api/members",
      schema: memberSchema,
      signal: controller.signal,
    });
    controller.abort();
    const error = await failure(pending);
    expect(error).toMatchObject({
      kind: "cancelled",
      status: null,
      code: "REQUEST_CANCELLED",
      path: "/api/members",
    });
  });

  it("throws a 401 without redirecting when no handler is given (browser)", async () => {
    const { client } = clientReturning(problem(401, "UNAUTHENTICATED", "Vui lòng đăng nhập"));
    const error = await failure(client.request({ path: "/api/me", schema: memberSchema }));
    expect(error).toMatchObject({ kind: "http", status: 401, code: "UNAUTHENTICATED" });
  });

  it("calls onUnauthenticated on 401, except for /api/auth/* (server)", async () => {
    const onUnauthenticated = vi.fn((): Promise<never> => Promise.reject(new Error("redirected")));
    const me = clientReturning(problem(401, "UNAUTHENTICATED", "Vui lòng đăng nhập"), {
      onUnauthenticated,
    });
    await expect(me.client.request({ path: "/api/me", schema: memberSchema })).rejects.toThrow(
      "redirected",
    );
    expect(onUnauthenticated).toHaveBeenCalledOnce();

    const login = clientReturning(problem(401, "INVALID_CREDENTIALS", "Sai email hoặc mật khẩu"), {
      onUnauthenticated,
    });
    const error = await failure(
      login.client.request({ method: "POST", path: "/api/auth/login", schema: z.void() }),
    );
    expect(error.code).toBe("INVALID_CREDENTIALS");
    expect(onUnauthenticated).toHaveBeenCalledOnce();
  });

  it("returns nothing for 204", async () => {
    const { client } = clientReturning(new Response(null, { status: 204 }));
    await expect(
      client.request({ method: "DELETE", path: "/api/titles/1", schema: z.void() }),
    ).resolves.toBeUndefined();
  });

  it("sends JSON, the extra headers, the Idempotency-Key and no-store", async () => {
    const { client, fetchMock } = clientReturning(jsonResponse(201, { id: 1, fullName: "An" }), {
      getHeaders: () => Promise.resolve({ Cookie: "sid=abc" }),
    });
    await client.request({
      method: "POST",
      path: "/api/loans",
      body: { memberId: 1 },
      schema: memberSchema,
      idempotencyKey: REQUEST_ID,
    });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("http://api/api/loans");
    expect(init).toMatchObject({
      method: "POST",
      body: JSON.stringify({ memberId: 1 }),
      cache: "no-store",
      headers: {
        Cookie: "sid=abc",
        "Content-Type": "application/json",
        "Idempotency-Key": REQUEST_ID,
      },
    });
  });

  it("refuses paths outside /api/ before sending anything", async () => {
    const { client, fetchMock } = clientReturning(jsonResponse(200, {}));
    for (const path of ["https://evil.example/api/x", "/other", "/api//x", "/api/\\x"]) {
      await expect(client.request({ path, schema: memberSchema })).rejects.toThrow(TypeError);
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
