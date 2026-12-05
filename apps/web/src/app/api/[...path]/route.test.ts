import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DELETE, GET, HEAD, OPTIONS, POST, PUT } from "./route";

const REQUEST_ID = "0b8f6a2e-1d5c-4f7a-9a36-2a4d1f0c9e11";

function stubFetch(result: Response | Error) {
  const fetchMock = vi.fn<typeof fetch>(() =>
    result instanceof Error ? Promise.reject(result) : Promise.resolve(result),
  );
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function sentHeaders(fetchMock: ReturnType<typeof stubFetch>): Headers {
  return fetchMock.mock.calls[0]?.[1]?.headers as Headers;
}

describe("/api gateway", () => {
  beforeEach(() => {
    vi.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("forwards method, path, query and body to NestJS and returns its answer as is", async () => {
    const fetchMock = stubFetch(
      new Response(JSON.stringify({ id: 7 }), {
        status: 201,
        headers: { "content-type": "application/json", "x-request-id": REQUEST_ID },
      }),
    );
    const response = await POST(
      new Request("http://localhost:3000/api/loans?dryRun=true", {
        method: "POST",
        headers: { "content-type": "application/json", "x-request-id": REQUEST_ID },
        body: JSON.stringify({ memberId: 1 }),
      }),
    );

    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect(url).toBe("http://127.0.0.1:4000/api/loans?dryRun=true");
    expect(init?.method).toBe("POST");
    expect(new TextDecoder().decode(init?.body as ArrayBuffer)).toBe('{"memberId":1}');
    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toEqual({ id: 7 });
    expect(response.headers.get("x-request-id")).toBe(REQUEST_ID);
    expect(response.headers.get("cache-control")).toBe("no-store");
  });

  it("sends only allowed headers and the session cookie", async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }));
    await DELETE(
      new Request("http://localhost:3000/api/titles/1", {
        method: "DELETE",
        headers: {
          cookie: "theme=dark; sid=abc123",
          origin: "https://bookshelf.example",
          "idempotency-key": REQUEST_ID,
          authorization: "Bearer leaked",
          "x-request-id": "not-a-uuid",
        },
      }),
    );
    const headers = sentHeaders(fetchMock);
    expect(headers.get("cookie")).toBe("sid=abc123");
    expect(headers.get("origin")).toBe("https://bookshelf.example");
    expect(headers.get("idempotency-key")).toBe(REQUEST_ID);
    expect(headers.get("authorization")).toBeNull();
    expect(headers.get("x-request-id")).toMatch(/^[0-9a-f-]{36}$/);
    expect(headers.get("x-request-id")).not.toBe("not-a-uuid");
  });

  it("returns every Set-Cookie and drops response headers that are not allowed", async () => {
    const upstream = new Response("{}", {
      status: 200,
      headers: { "content-type": "application/json", "x-powered-by": "Express" },
    });
    upstream.headers.append("set-cookie", "sid=new; HttpOnly");
    upstream.headers.append("set-cookie", "theme=dark");
    stubFetch(upstream);
    const response = await POST(
      new Request("http://localhost:3000/api/auth/login", { method: "POST", body: "{}" }),
    );
    expect(response.headers.getSetCookie()).toEqual(["sid=new; HttpOnly", "theme=dark"]);
    expect(response.headers.get("x-powered-by")).toBeNull();
  });

  it("answers 502 UPSTREAM_UNAVAILABLE when NestJS cannot be reached", async () => {
    stubFetch(new TypeError("fetch failed"));
    const response = await GET(new Request("http://localhost:3000/api/health"));
    expect(response.status).toBe(502);
    expect(response.headers.get("content-type")).toBe("application/problem+json");
    await expect(response.json()).resolves.toMatchObject({ code: "UPSTREAM_UNAVAILABLE" });
  });

  it("answers 504 UPSTREAM_TIMEOUT when NestJS does not answer in time", async () => {
    stubFetch(new DOMException("The operation timed out.", "TimeoutError"));
    const response = await GET(new Request("http://localhost:3000/api/health"));
    expect(response.status).toBe(504);
    await expect(response.json()).resolves.toMatchObject({ code: "UPSTREAM_TIMEOUT" });
  });

  it("refuses a body over the NestJS limit with 413, without calling NestJS", async () => {
    const fetchMock = stubFetch(new Response(null, { status: 204 }));
    const response = await POST(
      new Request("http://localhost:3000/api/members", {
        method: "POST",
        body: "x".repeat(100 * 1024 + 1),
      }),
    );
    expect(response.status).toBe(413);
    await expect(response.json()).resolves.toMatchObject({ code: "PAYLOAD_TOO_LARGE" });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("answers PUT, HEAD and OPTIONS with 405 REQUEST_REJECTED", async () => {
    for (const handler of [HEAD, OPTIONS]) {
      expect(handler(new Request("http://localhost:3000/api/loans")).status).toBe(405);
    }
    const response = PUT(new Request("http://localhost:3000/api/loans/1", { method: "PUT" }));
    expect(response.status).toBe(405);
    await expect(response.json()).resolves.toMatchObject({ code: "REQUEST_REJECTED" });
  });

  it("logs the request without its query, cookies or body", async () => {
    stubFetch(new Response(null, { status: 204 }));
    await GET(
      new Request("http://localhost:3000/api/titles?q=secret", { headers: { cookie: "sid=abc" } }),
    );
    const line = vi.mocked(console.info).mock.calls[0]?.[0] as string;
    expect(JSON.parse(line)).toMatchObject({ method: "GET", path: "/api/titles", status: 204 });
    expect(line).not.toContain("secret");
    expect(line).not.toContain("abc");
  });
});
