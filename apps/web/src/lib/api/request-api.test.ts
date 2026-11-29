import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { checkResultSchema } from "@bookshelf/shared";

import { ApiError } from "./api-error";
import { requestApi, type Transport } from "./request-api";

const memberSchema = z.object({ id: z.int(), fullName: z.string() });

function jsonResponse(status: number, body: unknown, contentType = "application/json"): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": contentType } });
}

function problem(status: number, code: string, detail: string, errors?: unknown[]): Response {
  return jsonResponse(
    status,
    { type: "about:blank", title: "x", status, detail, code, ...(errors ? { errors } : {}) },
    "application/problem+json",
  );
}

function transportReturning(response: Response | Error) {
  const fetchMock = vi.fn<typeof fetch>(() =>
    response instanceof Error ? Promise.reject(response) : Promise.resolve(response),
  );
  const onUnauthenticated = vi.fn((): never => {
    throw new Error("redirected");
  });
  const transport: Transport = { baseUrl: "http://api", fetch: fetchMock, onUnauthenticated };
  return { transport, fetchMock, onUnauthenticated };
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

describe("requestApi", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("returns typed data for a 2xx that matches the schema", async () => {
    const { transport } = transportReturning(jsonResponse(200, { id: 1, fullName: "An" }));
    await expect(
      requestApi({ path: "/api/members/1", schema: memberSchema }, transport),
    ).resolves.toEqual({ id: 1, fullName: "An" });
  });

  it("reads a 'not eligible' answer as data, not as an error (case 1)", async () => {
    const answer = { eligible: false, reasons: [{ code: "MEMBER_NOT_ACTIVE", message: "…" }] };
    const { transport } = transportReturning(jsonResponse(200, answer));
    await expect(
      requestApi({ path: "/api/x/check", schema: checkResultSchema }, transport),
    ).resolves.toEqual(answer);
  });

  it("turns a problem response into an ApiError with field errors (case 2)", async () => {
    const errors = [{ field: "email", code: "INVALID_FORMAT", message: "Email sai" }];
    const { transport } = transportReturning(
      problem(400, "VALIDATION_FAILED", "Dữ liệu không hợp lệ", errors),
    );
    const error = await failure(
      requestApi({ method: "POST", path: "/api/members", schema: memberSchema }, transport),
    );
    expect(error).toMatchObject({
      status: 400,
      code: "VALIDATION_FAILED",
      detail: "Dữ liệu không hợp lệ",
      fieldErrors: errors,
    });
  });

  describe("does not trust a 2xx on its own (case 3)", () => {
    it.each([
      ["an HTML page", new Response("<html>502 Bad Gateway</html>", { status: 200 })],
      ["an error object sent with 200", jsonResponse(200, { success: false, error: "x" })],
      ["a body of the wrong shape", jsonResponse(200, { id: "1" })],
    ])("rejects %s as UNEXPECTED_RESPONSE", async (_, response) => {
      vi.spyOn(console, "error").mockImplementation(() => {});
      const { transport } = transportReturning(response);
      const error = await failure(
        requestApi({ path: "/api/members/1", schema: memberSchema }, transport),
      );
      expect(error.code).toBe("UNEXPECTED_RESPONSE");
    });
  });

  it("reports an error that is not a problem response, e.g. 502 from nginx", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { transport } = transportReturning(
      new Response("<html>Bad Gateway</html>", { status: 502 }),
    );
    const error = await failure(
      requestApi({ path: "/api/members", schema: memberSchema }, transport),
    );
    expect(error).toMatchObject({ status: 502, code: "UNEXPECTED_RESPONSE" });
  });

  it("sends the user to sign in on 401", async () => {
    const { transport, onUnauthenticated } = transportReturning(
      problem(401, "UNAUTHENTICATED", "Vui lòng đăng nhập"),
    );
    await expect(requestApi({ path: "/api/me", schema: memberSchema }, transport)).rejects.toThrow(
      "redirected",
    );
    expect(onUnauthenticated).toHaveBeenCalledOnce();
  });

  it("returns a 401 from /api/auth/* to the screen instead of redirecting", async () => {
    const { transport, onUnauthenticated } = transportReturning(
      problem(401, "INVALID_CREDENTIALS", "Email hoặc mật khẩu không đúng"),
    );
    const error = await failure(
      requestApi({ method: "POST", path: "/api/auth/login", schema: z.void() }, transport),
    );
    expect(error.code).toBe("INVALID_CREDENTIALS");
    expect(onUnauthenticated).not.toHaveBeenCalled();
  });

  it("reports a network failure as NETWORK_ERROR", async () => {
    const { transport } = transportReturning(new TypeError("fetch failed"));
    const error = await failure(
      requestApi({ path: "/api/members", schema: memberSchema }, transport),
    );
    expect(error).toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  });

  it("returns nothing for 204", async () => {
    const { transport } = transportReturning(new Response(null, { status: 204 }));
    await expect(
      requestApi({ method: "DELETE", path: "/api/titles/1", schema: z.void() }, transport),
    ).resolves.toBeUndefined();
  });

  it("sends JSON and the Idempotency-Key", async () => {
    const { transport, fetchMock } = transportReturning(
      jsonResponse(201, { id: 1, fullName: "An" }),
    );
    await requestApi(
      {
        method: "POST",
        path: "/api/loans",
        body: { memberId: 1 },
        schema: memberSchema,
        idempotencyKey: "0b8f6a2e-1d5c-4f7a-9a36-2a4d1f0c9e11",
      },
      transport,
    );
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("http://api/api/loans");
    expect(init).toMatchObject({
      method: "POST",
      body: JSON.stringify({ memberId: 1 }),
      cache: "no-store",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": "0b8f6a2e-1d5c-4f7a-9a36-2a4d1f0c9e11",
      },
    });
  });
});
