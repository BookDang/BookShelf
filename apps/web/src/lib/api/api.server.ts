import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { type ApiRequest, requestApi } from "./request-api";
import { buildSignInPath } from "./sign-in-redirect";

// For Server Components and api/*.server.ts of each feature: calls the API
// directly on 127.0.0.1 and forwards the session cookie of the page request
// (overview 6.5).
export async function requestApiOnServer<T>(request: ApiRequest<T>): Promise<T> {
  const incoming = await headers();
  const cookie = incoming.get("cookie");
  return requestApi(request, {
    baseUrl: process.env.API_INTERNAL_URL ?? "http://127.0.0.1:4000",
    headers: cookie ? { cookie } : {},
    // middleware.ts (#19) puts the requested path in x-pathname
    onUnauthenticated: () => redirect(buildSignInPath(incoming.get("x-pathname"))),
  });
}
