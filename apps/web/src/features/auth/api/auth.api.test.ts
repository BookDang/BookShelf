import { describe, expect, it, vi } from "vitest";

import type { HttpClient, HttpRequest } from "@/lib/api";

import { createAuthApi } from "./auth.api";
import { authKeys, authQueries } from "./auth.queries";

const USER = { id: 3, email: "an@example.com", fullName: "Nguyễn Văn An", role: "LIBRARIAN" };

function fakeHttp(answer: unknown) {
  const request = vi.fn<(request: HttpRequest<unknown>) => Promise<unknown>>(() =>
    Promise.resolve(answer),
  );
  const http: HttpClient = { request: <T>(req: HttpRequest<T>) => request(req) as Promise<T> };
  return { http, request };
}

describe("createAuthApi", () => {
  it("signs in with POST /api/auth/login and checks the answer with the shared schema", async () => {
    const { http, request } = fakeHttp(USER);

    await expect(
      createAuthApi(http).login({ email: "an@example.com", password: "secret" }),
    ).resolves.toEqual(USER);

    const [call] = request.mock.calls[0] ?? [];
    expect(call).toMatchObject({
      method: "POST",
      path: "/api/auth/login",
      body: { email: "an@example.com", password: "secret" },
    });
    expect(call?.schema.safeParse(USER).success).toBe(true);
  });

  it("signs out with POST /api/auth/logout, which answers 204", async () => {
    const { http, request } = fakeHttp(undefined);

    await createAuthApi(http).logout();

    const [call] = request.mock.calls[0] ?? [];
    expect(call).toMatchObject({ method: "POST", path: "/api/auth/logout" });
    expect(call?.schema.safeParse(undefined).success).toBe(true);
  });

  it("reads the current user with GET /api/me and passes the signal of the query", async () => {
    const { http, request } = fakeHttp(USER);
    const controller = new AbortController();

    await authQueries
      .currentUser(createAuthApi(http))
      .queryFn?.({ signal: controller.signal } as never);

    expect(request.mock.calls[0]?.[0]).toMatchObject({ path: "/api/me" });
    expect(request.mock.calls[0]?.[0].signal).toBe(controller.signal);
  });

  it("keys the current user under the auth module", () => {
    expect(authKeys.currentUser()).toEqual(["auth", "current-user"]);
  });
});
