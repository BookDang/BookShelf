import { type DefaultError, dehydrate, type QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, expectTypeOf, it, vi } from "vitest";

import { ERROR_CODE } from "@bookshelf/shared";

import { ApiError, type ApiErrorKind } from "@/lib/api";

import { createBrowserQueryClient, createServerQueryClient } from "./query-client";

function apiError(kind: ApiErrorKind, status: number | null = null, path = "/api/loans"): ApiError {
  return new ApiError({ kind, status, code: "X", message: "x", path });
}

function sessionExpired(path = "/api/loans"): ApiError {
  return new ApiError({
    kind: "http",
    status: 401,
    code: ERROR_CODE.UNAUTHENTICATED,
    message: "Vui lòng đăng nhập",
    path,
  });
}

// A query function that fails with the given errors, then answers "ok"
function failingThenOk(...errors: ApiError[]) {
  return vi.fn(() => {
    const error = errors.shift();
    return error ? Promise.reject(error) : Promise.resolve("ok");
  });
}

function runMutation(queryClient: QueryClient, mutationFn: () => Promise<unknown>) {
  return queryClient.getMutationCache().build(queryClient, { mutationFn }).execute(undefined);
}

afterEach(() => {
  vi.useRealTimers();
});

describe("createBrowserQueryClient", () => {
  it("types query errors as ApiError", () => {
    expectTypeOf<DefaultError>().toEqualTypeOf<ApiError>();
  });

  it("retries a query twice on network failures, waiting 1 s then 2 s", async () => {
    vi.useFakeTimers();
    const queryClient = createBrowserQueryClient({ onSessionExpired: vi.fn() });
    const queryFn = failingThenOk(apiError("network"), apiError("http", 503));

    const result = queryClient.fetchQuery({ queryKey: ["loans"], queryFn });
    await vi.advanceTimersByTimeAsync(999);
    expect(queryFn).toHaveBeenCalledTimes(1);
    await vi.advanceTimersByTimeAsync(1);
    expect(queryFn).toHaveBeenCalledTimes(2);
    await vi.advanceTimersByTimeAsync(2000);

    await expect(result).resolves.toBe("ok");
    expect(queryFn).toHaveBeenCalledTimes(3);
  });

  it("gives up after the second retry", async () => {
    vi.useFakeTimers();
    const queryClient = createBrowserQueryClient({ onSessionExpired: vi.fn() });
    const last = apiError("timeout");
    const queryFn = failingThenOk(apiError("timeout"), apiError("timeout"), last);

    const result = queryClient.fetchQuery({ queryKey: ["loans"], queryFn });
    const settled = expect(result).rejects.toBe(last);
    await vi.advanceTimersByTimeAsync(3000);

    await settled;
    expect(queryFn).toHaveBeenCalledTimes(3);
  });

  it.each([
    ["a 4xx", apiError("http", 404)],
    ["an invalid response", apiError("invalid_response")],
    ["a cancelled call", apiError("cancelled")],
  ])("does not retry %s", async (_, error) => {
    const queryClient = createBrowserQueryClient({ onSessionExpired: vi.fn() });
    const queryFn = failingThenOk(error);

    await expect(queryClient.fetchQuery({ queryKey: ["loans"], queryFn })).rejects.toBe(error);
    expect(queryFn).toHaveBeenCalledTimes(1);
  });

  it("never retries a mutation, even after a network failure", async () => {
    const queryClient = createBrowserQueryClient({ onSessionExpired: vi.fn() });
    const error = apiError("network");
    const mutationFn = vi.fn(() => Promise.reject(error));

    await expect(runMutation(queryClient, mutationFn)).rejects.toBe(error);
    expect(mutationFn).toHaveBeenCalledTimes(1);
  });

  it("does not leave an error behind when a query is cancelled", async () => {
    const onSessionExpired = vi.fn();
    const queryClient = createBrowserQueryClient({ onSessionExpired });
    let received: AbortSignal | undefined;
    const queryFn = ({ signal }: { signal: AbortSignal }) => {
      received = signal;
      return new Promise<string>((_, reject) => {
        signal.addEventListener("abort", () => reject(apiError("cancelled")));
      });
    };

    void queryClient.prefetchQuery({ queryKey: ["loans"], queryFn });
    await vi.waitFor(() => expect(received).toBeDefined());
    await queryClient.cancelQueries({ queryKey: ["loans"] });

    expect(received?.aborted).toBe(true);
    expect(queryClient.getQueryState(["loans"])).toMatchObject({ status: "pending", error: null });
    expect(onSessionExpired).not.toHaveBeenCalled();
  });

  it("keeps the error as an error: a failed query is not turned into data", async () => {
    const queryClient = createBrowserQueryClient({ onSessionExpired: vi.fn() });
    const error = apiError("http", 422);

    await expect(
      queryClient.fetchQuery({ queryKey: ["loans"], queryFn: () => Promise.reject(error) }),
    ).rejects.toBe(error);
    expect(queryClient.getQueryState(["loans"])).toMatchObject({ status: "error", error });
    expect(queryClient.getQueryData(["loans"])).toBeUndefined();
  });

  describe("when the session is lost", () => {
    it("clears the cache and signs the user in again, once", async () => {
      const onSessionExpired = vi.fn();
      const queryClient = createBrowserQueryClient({ onSessionExpired });
      queryClient.setQueryData(["members", 1], { fullName: "Nguyễn Văn A" });

      const first = queryClient.fetchQuery({
        queryKey: ["loans"],
        queryFn: () => Promise.reject(sessionExpired()),
      });
      const second = runMutation(queryClient, () => Promise.reject(sessionExpired()));

      await expect(first).rejects.toMatchObject({ status: 401 });
      await expect(second).rejects.toMatchObject({ status: 401 });
      expect(queryClient.getQueryData(["members", 1])).toBeUndefined();
      expect(onSessionExpired).toHaveBeenCalledTimes(1);
    });

    it("leaves a 401 from /api/auth/* to the screen", async () => {
      const onSessionExpired = vi.fn();
      const queryClient = createBrowserQueryClient({ onSessionExpired });
      queryClient.setQueryData(["members", 1], { fullName: "Nguyễn Văn A" });

      await expect(
        runMutation(queryClient, () => Promise.reject(sessionExpired("/api/auth/login"))),
      ).rejects.toMatchObject({ status: 401 });

      expect(onSessionExpired).not.toHaveBeenCalled();
      expect(queryClient.getQueryData(["members", 1])).toBeDefined();
    });

    it("does nothing for other errors", async () => {
      const onSessionExpired = vi.fn();
      const queryClient = createBrowserQueryClient({ onSessionExpired });

      await expect(
        queryClient.fetchQuery({
          queryKey: ["loans"],
          queryFn: () => Promise.reject(apiError("http", 403)),
        }),
      ).rejects.toMatchObject({ status: 403 });

      expect(onSessionExpired).not.toHaveBeenCalled();
    });
  });
});

describe("createServerQueryClient", () => {
  it("creates a new client every time, so requests never share data", () => {
    expect(createServerQueryClient()).not.toBe(createServerQueryClient());
  });

  it("does not retry on the server", async () => {
    const queryClient = createServerQueryClient();
    const queryFn = failingThenOk(apiError("network"));

    await expect(queryClient.fetchQuery({ queryKey: ["loans"], queryFn })).rejects.toMatchObject({
      kind: "network",
    });
    expect(queryFn).toHaveBeenCalledTimes(1);
  });
});

describe("server prefetch and hydration (ADR-0003 section 3.1)", () => {
  it("sends successful answers to the browser", async () => {
    const queryClient = createServerQueryClient();
    await queryClient.prefetchQuery({ queryKey: ["loans"], queryFn: () => Promise.resolve("ok") });

    expect(dehydrate(queryClient).queries.map(({ queryKey }) => queryKey)).toEqual([["loans"]]);
  });

  it("never puts a failed query into the HTML (section 7)", async () => {
    const queryClient = createServerQueryClient();
    await queryClient.prefetchQuery({
      queryKey: ["loans"],
      queryFn: () => Promise.reject(apiError("http", 500)),
    });

    expect(dehydrate(queryClient).queries).toEqual([]);
  });

  it("lets fetchQuery throw, so a page can call notFound() or redirect()", async () => {
    const queryClient = createServerQueryClient();
    const error = apiError("http", 404);

    await expect(
      queryClient.fetchQuery({ queryKey: ["loans"], queryFn: () => Promise.reject(error) }),
    ).rejects.toBe(error);
  });
});
