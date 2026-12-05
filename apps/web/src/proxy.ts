import { type NextRequest, NextResponse } from "next/server";

import { SESSION_COOKIE_NAME } from "@bookshelf/shared";

import { buildSignInPath, PATHNAME_HEADER } from "@/lib/api/sign-in-redirect";
import { isPublicPath } from "@/lib/auth/areas";

// Runs before every page (overview section 6.6). It only checks that a
// session cookie is there: whether the session is still valid and which role
// it has is asked from the API by the layout of each area.
export function proxy(request: NextRequest): NextResponse {
  const { pathname, search } = request.nextUrl;
  const pathWithQuery = pathname + search;

  if (!isPublicPath(pathname) && !request.cookies.has(SESSION_COOKIE_NAME)) {
    return NextResponse.redirect(new URL(buildSignInPath(pathWithQuery), request.url));
  }

  // A Server Component cannot read its own URL; serverHttp reads it here to
  // send the user back after signing in. Set on every request, so a value
  // sent by the browser is never trusted.
  const headers = new Headers(request.headers);
  headers.set(PATHNAME_HEADER, pathWithQuery);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  // Not /api: the gateway forwards it to NestJS, which checks the session
  // itself (ADR-0004). Not the files Next.js serves for the pages.
  matcher: ["/((?!api(?:/|$)|_next/|favicon\\.ico$).*)"],
};
