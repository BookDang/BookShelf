import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";

import { config, proxy } from "./proxy";

function request(path: string, cookie?: string): NextRequest {
  return new NextRequest(`http://localhost:3000${path}`, {
    headers: cookie ? { cookie } : {},
  });
}

describe("proxy", () => {
  it("sends a visitor without a session cookie to sign in, with the way back", () => {
    const response = proxy(request("/staff/loans?page=2"));

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe(
      "http://localhost:3000/login?next=%2Fstaff%2Floans%3Fpage%3D2",
    );
  });

  it("lets a request with a session cookie through and tells the page its path", () => {
    const response = proxy(request("/staff/loans?page=2", "theme=dark; sid=abc"));

    expect(response.headers.get("location")).toBeNull();
    expect(response.headers.get("x-middleware-next")).toBe("1");
    expect(response.headers.get("x-middleware-request-x-pathname")).toBe("/staff/loans?page=2");
  });

  it("replaces an x-pathname sent by the browser", () => {
    const incoming = new NextRequest("http://localhost:3000/books/1", {
      headers: { cookie: "sid=abc", "x-pathname": "//evil.example" },
    });

    const response = proxy(incoming);

    expect(response.headers.get("x-middleware-request-x-pathname")).toBe("/books/1");
  });

  it.each(["/login", "/login?next=%2Fstaff", "/activate/token", "/reset-password"])(
    "opens the public page %s without a session",
    (path) => {
      const response = proxy(request(path));

      expect(response.headers.get("x-middleware-next")).toBe("1");
    },
  );

  it("does not take another cookie for the session", () => {
    const response = proxy(request("/", "sidebar=open"));

    expect(response.headers.get("location")).toBe("http://localhost:3000/login?next=%2F");
  });
});

describe("proxy matcher", () => {
  it.each([
    ["/", true],
    ["/staff/loans/5", true],
    ["/login", true],
    ["/apitude", true],
    ["/api", false],
    ["/api/health", false],
    ["/_next/static/chunks/app.js", false],
    ["/favicon.ico", false],
  ])("%s runs the proxy: %s", (url, expected) => {
    expect(unstable_doesMiddlewareMatch({ config, url })).toBe(expected);
  });
});
