// The sign-in page with a way back to where the user was (overview 6.6).
// Only same-site paths are kept, so the link cannot send the user elsewhere.
export function buildSignInPath(returnTo: string | null | undefined): string {
  if (!returnTo || !returnTo.startsWith("/") || returnTo.startsWith("//")) return "/login";
  return `/login?next=${encodeURIComponent(returnTo)}`;
}
