import { z } from "zod";

import {
  type CurrentUser,
  currentUserSchema,
  ERROR_CODE,
  type LoginCommand,
} from "@bookshelf/shared";

import type { HttpClient } from "@/lib/api";

type CallOptions = {
  // From TanStack Query, so a call is cancelled when the screen no longer needs it
  signal?: AbortSignal;
};

// Codes the sign-in form shows with its own sentence (FR section 4.2); every
// other error goes to the shared handling (api-conventions.md section 11.5)
export const LOGIN_ERROR_CODES = [
  ERROR_CODE.INVALID_CREDENTIALS,
  ERROR_CODE.TOO_MANY_LOGIN_ATTEMPTS,
] as const;
export type LoginErrorCode = (typeof LOGIN_ERROR_CODES)[number];

// SDK of the auth module (ADR-0003 section 3). It takes serverHttp or
// browserHttp from its caller and lets every ApiError through unchanged.
export function createAuthApi(http: HttpClient) {
  return {
    // FR-01-01. The API sets the session cookie and answers with the account.
    // A 401 here is a wrong email or password, not a lost session (isSessionExpired).
    login(command: LoginCommand): Promise<CurrentUser> {
      return http.request({
        method: "POST",
        path: "/api/auth/login",
        body: command,
        schema: currentUserSchema,
      });
    },

    // FR-01-02. Ends the session on the server; answers 204
    logout(): Promise<void> {
      return http.request({ method: "POST", path: "/api/auth/logout", schema: z.void() });
    },

    // The signed-in account and its role (overview section 6.6)
    getCurrentUser({ signal }: CallOptions = {}): Promise<CurrentUser> {
      return http.request({ path: "/api/me", schema: currentUserSchema, signal });
    },
  };
}

export type AuthApi = ReturnType<typeof createAuthApi>;
