// Path and query of the page being rendered. proxy.ts sets it on the request,
// because a Server Component cannot read its own URL; serverHttp uses it to
// send the user back after signing in (overview section 6.6). Kept out of
// http.server.ts so that proxy.ts does not load server-only code.
export const PATHNAME_HEADER = "x-pathname";

// Any fixed origin works: it only tells whether a path stays on this site
const SAME_SITE_BASE = "http://bookshelf.invalid";

// A path of this site, normalised as a browser reads it, or null when the
// value would leave the site. Browsers read "/\evil.example" or
// "/\t/evil.example" as "//evil.example", so the path is parsed like a browser
// would instead of being checked by its first characters (ADR-0003 section 7).
export function toSameSitePath(value: string | null | undefined): string | null {
  if (!value?.startsWith("/")) return null;
  let url: URL;
  try {
    url = new URL(value, SAME_SITE_BASE);
  } catch {
    return null;
  }
  if (url.origin !== SAME_SITE_BASE) return null;
  return url.pathname + url.search + url.hash;
}

// The sign-in page with a way back to where the user was (overview 6.6). Only
// same-site paths are kept, so the link cannot send the user elsewhere.
export function buildSignInPath(returnTo: string | null | undefined): string {
  const path = toSameSitePath(returnTo);
  return path === null ? "/login" : `/login?next=${encodeURIComponent(path)}`;
}
