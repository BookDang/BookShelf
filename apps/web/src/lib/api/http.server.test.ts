import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { ApiError } from "./api-error";
import { serverHttp } from "./http.server";

const memberSchema = z.object({ id: z.int() });

vi.mock("next/headers", () => ({
  headers: () =>
    Promise.resolve(
      new Headers({
        cookie: "theme=dark; sid=abc123",
        "x-pathname": "/staff/loans?page=2",
      }),
    ),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string): never => {
    throw new Error(`redirect ${url}`);
  },
}));

function stubFetch(response: Response) {
  const fetchMock = vi.fn<typeof fetch>(() => Promise.resolve(response));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function problem(status: number, code: string): Response {
  return new Response(
    JSON.stringify({ type: "about:blank", title: "x", status, detail: "x", code }),
    { status, headers: { "content-type": "application/problem+json" } },
  );
}

describe("serverHttp", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("calls NestJS directly with only the session cookie and a request id", async () => {
    const fetchMock = stubFetch(Response.json({ id: 1 }));
    await expect(serverHttp.request({ path: "/api/me", schema: memberSchema })).resolves.toEqual({
      id: 1,
    });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("http://127.0.0.1:4000/api/me");
    const headers = init?.headers as Record<string, string>;
    expect(headers.Cookie).toBe("sid=abc123");
    expect(headers["X-Request-Id"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("redirects to sign in, with the way back, on 401", async () => {
    stubFetch(problem(401, "UNAUTHENTICATED"));
    await expect(serverHttp.request({ path: "/api/me", schema: memberSchema })).rejects.toThrow(
      "redirect /login?next=%2Fstaff%2Floans%3Fpage%3D2",
    );
  });

  it("leaves a 401 from /api/auth/* to the screen", async () => {
    stubFetch(problem(401, "INVALID_CREDENTIALS"));
    const call = serverHttp.request({ method: "POST", path: "/api/auth/login", schema: z.void() });
    await expect(call).rejects.toBeInstanceOf(ApiError);
  });
});
