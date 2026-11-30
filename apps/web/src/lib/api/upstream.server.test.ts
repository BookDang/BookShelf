import { describe, expect, it } from "vitest";

import {
  isForwardablePath,
  pickSessionCookie,
  problemResponse,
  resolveRequestId,
} from "./upstream.server";

const REQUEST_ID = "0b8f6a2e-1d5c-4f7a-9a36-2a4d1f0c9e11";

describe("isForwardablePath", () => {
  it("accepts paths under /api/", () => {
    expect(isForwardablePath("/api/loans")).toBe(true);
    expect(isForwardablePath("/api/titles/12/copies")).toBe(true);
  });

  it("refuses paths that leave /api/, also when percent-encoded", () => {
    for (const path of [
      "/other",
      "/api",
      "/api/../admin",
      "/api/%2e%2e/admin",
      "/api/%2F%2Fevil.example",
      "/api/x%5Cy",
      "/api/%E0%A4%A",
    ]) {
      expect(isForwardablePath(path)).toBe(false);
    }
  });
});

describe("pickSessionCookie", () => {
  it("keeps only the session cookie", () => {
    expect(pickSessionCookie("theme=dark; sid=abc123; other=1")).toBe("sid=abc123");
    expect(pickSessionCookie("theme=dark")).toBeNull();
    expect(pickSessionCookie(null)).toBeNull();
  });
});

describe("resolveRequestId", () => {
  it("keeps a UUID and replaces anything else", () => {
    expect(resolveRequestId(REQUEST_ID)).toBe(REQUEST_ID);
    expect(resolveRequestId("<script>")).toMatch(/^[0-9a-f-]{36}$/);
    expect(resolveRequestId(null)).toMatch(/^[0-9a-f-]{36}$/);
  });
});

describe("problemResponse", () => {
  it("answers in the API error format with the request id", async () => {
    const response = problemResponse(502, "UPSTREAM_UNAVAILABLE", "Không kết nối được", REQUEST_ID);
    expect(response.status).toBe(502);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
    expect(response.headers.get("x-request-id")).toBe(REQUEST_ID);
    await expect(response.json()).resolves.toEqual({
      type: "about:blank",
      title: "Bad Gateway",
      status: 502,
      detail: "Không kết nối được",
      code: "UPSTREAM_UNAVAILABLE",
    });
  });
});
