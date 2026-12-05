import { describe, expect, it } from "vitest";

import { ApiError, type ApiErrorKind } from "@/lib/api";

import { isRetryableError, queryRetryDelay, shouldRetryQuery } from "./retry";

function apiError(kind: ApiErrorKind, status: number | null = null): ApiError {
  return new ApiError({ kind, status, code: "X", message: "x" });
}

describe("isRetryableError", () => {
  it.each([
    ["network", apiError("network")],
    ["timeout", apiError("timeout")],
    ["http 500", apiError("http", 500)],
    ["http 502 from the gateway", apiError("http", 502)],
    ["http 504 from the gateway", apiError("http", 504)],
  ])("retries %s", (_, error) => {
    expect(isRetryableError(error)).toBe(true);
  });

  it.each([
    ["http 400", apiError("http", 400)],
    ["http 401", apiError("http", 401)],
    ["http 404", apiError("http", 404)],
    ["http 409", apiError("http", 409)],
    ["http 422", apiError("http", 422)],
    ["invalid_response", apiError("invalid_response")],
    ["cancelled", apiError("cancelled")],
    ["an error that is not ApiError", new TypeError("bug")],
  ])("does not retry %s", (_, error) => {
    expect(isRetryableError(error)).toBe(false);
  });
});

describe("shouldRetryQuery", () => {
  it("retries a retryable error at most twice", () => {
    const error = apiError("network");
    expect([0, 1, 2].map((failureCount) => shouldRetryQuery(failureCount, error))).toEqual([
      true,
      true,
      false,
    ]);
  });

  it("never retries an error that is not retryable", () => {
    expect(shouldRetryQuery(0, apiError("http", 404))).toBe(false);
  });
});

describe("queryRetryDelay", () => {
  it("waits 1 second, then 2 seconds", () => {
    expect([queryRetryDelay(0), queryRetryDelay(1)]).toEqual([1000, 2000]);
  });
});
