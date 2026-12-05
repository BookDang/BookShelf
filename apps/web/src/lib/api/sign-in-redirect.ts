// Any fixed origin works: it only tells whether a path stays on this site
const SAME_SITE_BASE = "http://bookshelf.invalid";

// The sign-in page with a way back to where the user was (overview 6.6).
// Only same-site paths are kept, so the link cannot send the user elsewhere
// (ADR-0003 section 7). Browsers read "/\evil.example" or "/\t/evil.example"
// as "//evil.example", so the path is parsed like a browser would instead of
// being checked by its first characters.
export function buildSignInPath(returnTo: string | null | undefined): string {
  if (!returnTo?.startsWith("/")) return "/login";
  let url: URL;
  try {
    url = new URL(returnTo, SAME_SITE_BASE);
  } catch {
    return "/login";
  }
  if (url.origin !== SAME_SITE_BASE) return "/login";
  return `/login?next=${encodeURIComponent(url.pathname + url.search + url.hash)}`;
}
