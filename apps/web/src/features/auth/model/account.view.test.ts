import { describe, expect, it } from "vitest";

import { pathAfterSignIn, roleLabel, toHeaderUser } from "./account.view";

describe("pathAfterSignIn", () => {
  it.each([
    ["LIBRARIAN", "/staff/loans/5?tab=items", "/staff/loans/5?tab=items"],
    ["MEMBER", "/books/12", "/books/12"],
    // A page of the other area goes to the user's own home
    ["MEMBER", "/staff/loans", "/"],
    ["ADMIN", "/books/12", "/staff"],
    // Nothing to go back to, a public page or another site
    ["LIBRARIAN", null, "/staff"],
    ["MEMBER", "/login?next=%2F", "/"],
    ["MEMBER", "https://evil.example/", "/"],
    ["MEMBER", "/\\evil.example", "/"],
    ["LIBRARIAN", "/staffroom", "/staff"],
  ] as const)("%s with next=%s goes to %s", (role, next, path) => {
    expect(pathAfterSignIn(role, next)).toBe(path);
  });
});

describe("toHeaderUser", () => {
  it("shows the name and the role in Vietnamese", () => {
    expect(
      toHeaderUser({ id: 1, email: "an@example.com", fullName: "Nguyễn Văn An", role: "ADMIN" }),
    ).toEqual({ name: "Nguyễn Văn An", roleLabel: "Quản trị viên" });
  });

  it("shows the email when the account has no name", () => {
    expect(
      toHeaderUser({ id: 2, email: "binh@example.com", fullName: null, role: "MEMBER" }),
    ).toEqual({
      name: "binh@example.com",
      roleLabel: roleLabel("MEMBER"),
    });
  });
});
