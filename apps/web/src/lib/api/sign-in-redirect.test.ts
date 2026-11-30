import { describe, expect, it } from "vitest";

import { buildSignInPath } from "./sign-in-redirect";

describe("buildSignInPath", () => {
  it("keeps the page to come back to", () => {
    expect(buildSignInPath("/staff/loans?page=2")).toBe("/login?next=%2Fstaff%2Floans%3Fpage%3D2");
  });

  it("drops a missing or foreign target", () => {
    expect(buildSignInPath(null)).toBe("/login");
    expect(buildSignInPath("https://evil.example")).toBe("/login");
    expect(buildSignInPath("//evil.example")).toBe("/login");
  });

  it("drops paths that browsers turn into another site", () => {
    expect(buildSignInPath("/\\evil.example")).toBe("/login");
    expect(buildSignInPath("/\t/evil.example")).toBe("/login");
    expect(buildSignInPath("/\n/evil.example")).toBe("/login");
  });
});
