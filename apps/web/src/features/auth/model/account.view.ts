import { type CurrentUser, ROLE, type Role } from "@bookshelf/shared";

import { toSameSitePath } from "@/lib/api/sign-in-redirect";
import { homePathForRole, isPublicPath, isStaffPath, isStaffRole } from "@/lib/auth/areas";

const ROLE_LABELS: Record<Role, string> = {
  [ROLE.ADMIN]: "Quản trị viên",
  [ROLE.LIBRARIAN]: "Thủ thư",
  [ROLE.MEMBER]: "Độc giả",
};

export function roleLabel(role: Role): string {
  return ROLE_LABELS[role];
}

// Where to go after signing in: back to `next` when it is a page of the
// user's own area, otherwise the home of the role (overview section 6.6).
// `next` comes from the URL, so only same-site paths are followed.
export function pathAfterSignIn(role: Role, next: string | null | undefined): string {
  const path = toSameSitePath(next);
  if (path === null) return homePathForRole(role);
  const pathname = new URL(path, "http://bookshelf.invalid").pathname;
  if (isPublicPath(pathname) || isStaffPath(pathname) !== isStaffRole(role)) {
    return homePathForRole(role);
  }
  return path;
}

// What the header shows about the user; a member's name lives in the member
// profile, so the email stands in for it
export function toHeaderUser(user: CurrentUser): { name: string; roleLabel: string } {
  return { name: user.fullName ?? user.email, roleLabel: roleLabel(user.role) };
}
