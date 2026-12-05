import { describe, expect, it } from "vitest";

import { toFieldErrors } from "../common/field-errors.js";
import { currentUserSchema, loginRequestSchema } from "./auth.schema.js";

describe("loginRequestSchema", () => {
  it("trims the email and lowers its case, and keeps the password as typed", () => {
    expect(loginRequestSchema.parse({ email: "  An@Example.COM ", password: " p@ss " })).toEqual({
      email: "an@example.com",
      password: " p@ss ",
    });
  });

  it.each([
    [
      { email: "", password: "" },
      ["email: Vui lòng nhập thông tin này", "password: Vui lòng nhập thông tin này"],
    ],
    [{ email: "an@", password: "x" }, ["email: Email không đúng định dạng"]],
  ])("gives the Vietnamese field errors of the API for %j", (input, expected) => {
    const result = loginRequestSchema.safeParse(input);

    expect(result.success).toBe(false);
    if (result.success) return;
    expect(toFieldErrors(result.error, input).map((e) => `${e.field}: ${e.message}`)).toEqual(
      expected,
    );
  });
});

describe("currentUserSchema", () => {
  it("accepts a member without a name", () => {
    const user = { id: 7, email: "an@example.com", fullName: null, role: "MEMBER" };

    expect(currentUserSchema.parse(user)).toEqual(user);
  });

  it("refuses a role it does not know", () => {
    expect(
      currentUserSchema.safeParse({ id: 7, email: "a@b.c", fullName: null, role: "GUEST" }).success,
    ).toBe(false);
  });
});
