import { describe, expect, it } from "vitest";

import { homePathForRole, isPublicPath, isStaffPath } from "./areas";

describe("homePathForRole", () => {
  it.each([
    ["ADMIN", "/staff"],
    ["LIBRARIAN", "/staff"],
    ["MEMBER", "/"],
  ] as const)("sends %s to %s", (role, path) => {
    expect(homePathForRole(role)).toBe(path);
  });
});

describe("isPublicPath", () => {
  it.each([
    ["/login", true],
    ["/reset-password/abc", true],
    ["/loginx", false],
    ["/", false],
  ])("%s → %s", (path, expected) => {
    expect(isPublicPath(path)).toBe(expected);
  });
});

describe("isStaffPath", () => {
  it.each([
    ["/staff", true],
    ["/staff/loans/5", true],
    ["/staffroom", false],
    ["/books/1", false],
  ])("%s → %s", (path, expected) => {
    expect(isStaffPath(path)).toBe(expected);
  });
});
