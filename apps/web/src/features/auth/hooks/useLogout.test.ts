// @vitest-environment happy-dom
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";

import type { AuthApi } from "../api/auth.api";
import { useLogout } from "./useLogout";

function setup(logout: AuthApi["logout"]) {
  const queryClient = new QueryClient();
  queryClient.setQueryData(["auth", "current-user"], { id: 1 });
  const onSignedOut = vi.fn();
  const api = { logout } as AuthApi;
  const wrapper = ({ children }: { children: ReactNode }) =>
    createElement(QueryClientProvider, { client: queryClient }, children);
  const { result } = renderHook(() => useLogout({ onSignedOut, api }), { wrapper });
  return { queryClient, onSignedOut, result };
}

describe("useLogout", () => {
  it("ends the session, drops the cached data and leaves", async () => {
    const logout = vi.fn(() => Promise.resolve());
    const { queryClient, onSignedOut, result } = setup(logout);

    act(() => {
      result.current.signOut();
    });

    await waitFor(() => {
      expect(onSignedOut).toHaveBeenCalledOnce();
    });
    expect(logout).toHaveBeenCalledOnce();
    expect(queryClient.getQueryData(["auth", "current-user"])).toBeUndefined();
  });

  it("leaves even when the API call fails", async () => {
    const { queryClient, onSignedOut, result } = setup(() => Promise.reject(new Error("down")));

    act(() => {
      result.current.signOut();
    });

    await waitFor(() => {
      expect(onSignedOut).toHaveBeenCalledOnce();
    });
    expect(queryClient.getQueryData(["auth", "current-user"])).toBeUndefined();
  });
});
