// Name of the session cookie NestJS sets on sign-in (overview section 9.1).
// The API sets it; Next.js forwards it (ADR-0004) and proxy.ts checks it is there.
export const SESSION_COOKIE_NAME = "sid";
