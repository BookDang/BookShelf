import "server-only";

import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { REQUEST_ID_HEADER } from "@bookshelf/shared";

import { createHttpClient } from "./http-core";
import { buildSignInPath, PATHNAME_HEADER } from "./sign-in-redirect";
import {
  getUpstreamBaseUrl,
  pickSessionCookie,
  resolveRequestId,
  UPSTREAM_TIMEOUT_MS,
} from "./upstream.server";

// For Server Components (ADR-0003 section 3.1): calls NestJS directly on the
// internal address, not through the gateway, and forwards only the session
// cookie of the page request.
export const serverHttp = createHttpClient({
  baseUrl: getUpstreamBaseUrl(),
  timeoutMs: UPSTREAM_TIMEOUT_MS,
  async getHeaders() {
    const incoming = await headers();
    const cookie = pickSessionCookie(incoming.get("cookie"));
    return {
      [REQUEST_ID_HEADER]: resolveRequestId(incoming.get(REQUEST_ID_HEADER)),
      ...(cookie ? { Cookie: cookie } : {}),
    };
  },
  async onUnauthenticated() {
    const incoming = await headers();
    redirect(buildSignInPath(incoming.get(PATHNAME_HEADER)));
  },
});
