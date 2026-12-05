import { ROLE, type Role } from "@bookshelf/shared";

// Areas of the site and who may open them (overview section 6.1, 6.6). Plain
// functions, so proxy.ts can use them without loading any React code.

export const STAFF_HOME_PATH = "/staff";
export const MEMBER_HOME_PATH = "/";

// Pages open without signing in
export const PUBLIC_PATHS = ["/login", "/activate", "/reset-password"] as const;

function isUnder(path: string, base: string): boolean {
  return path === base || path.startsWith(`${base}/`);
}

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some((publicPath) => isUnder(pathname, publicPath));
}

export function isStaffPath(pathname: string): boolean {
  return isUnder(pathname, STAFF_HOME_PATH);
}

export function isStaffRole(role: Role): boolean {
  return role !== ROLE.MEMBER;
}

// Each role has its own area; staff opening "/" are sent to /staff
export function homePathForRole(role: Role): string {
  return isStaffRole(role) ? STAFF_HOME_PATH : MEMBER_HOME_PATH;
}
