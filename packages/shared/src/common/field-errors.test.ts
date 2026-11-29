import { describe, expect, it } from "vitest";
import { z } from "zod";

import { toFieldErrors } from "./field-errors.js";

function errorsFor(schema: z.ZodType, input: unknown) {
  const result = schema.safeParse(input);
  if (result.success) throw new Error("expected the input to be invalid");
  return toFieldErrors(result.error, input);
}

describe("toFieldErrors", () => {
  const schema = z.object({
    fullName: z.string().trim().min(1).max(100),
    email: z.email(),
    publicationYear: z.int().min(1000),
    role: z.enum(["ADMIN", "LIBRARIAN"]),
    copyCodes: z.array(z.string().min(1)).min(1).max(3),
  });

  it("reports a missing field and a blank text as REQUIRED", () => {
    expect(errorsFor(schema.pick({ fullName: true }), {})).toEqual([
      { field: "fullName", code: "REQUIRED", message: "Vui lòng nhập thông tin này" },
    ]);
    expect(errorsFor(schema.pick({ fullName: true }), { fullName: "   " })[0]?.code).toBe(
      "REQUIRED",
    );
  });

  it("gives each built-in check a code and a Vietnamese message", () => {
    const errors = errorsFor(schema, {
      fullName: "x".repeat(101),
      email: "not-an-email",
      publicationYear: 999,
      role: "MEMBER",
      copyCodes: [],
    });
    expect(errors).toEqual([
      { field: "fullName", code: "TOO_LONG", message: "Tối đa 100 ký tự" },
      { field: "email", code: "INVALID_FORMAT", message: "Email không đúng định dạng" },
      { field: "publicationYear", code: "TOO_SMALL", message: "Giá trị nhỏ nhất là 1000" },
      {
        field: "role",
        code: "INVALID_OPTION",
        message: "Giá trị không nằm trong danh sách cho phép",
      },
      { field: "copyCodes", code: "TOO_SHORT", message: "Cần ít nhất 1 mục" },
    ]);
  });

  it("uses dotted paths with array indexes for nested fields", () => {
    const errors = errorsFor(schema.pick({ copyCodes: true }), { copyCodes: ["A1", ""] });
    expect(errors).toEqual([
      { field: "copyCodes.1", code: "REQUIRED", message: "Vui lòng nhập thông tin này" },
    ]);
  });

  it("reports a value of the wrong type as INVALID_TYPE", () => {
    expect(errorsFor(schema.pick({ publicationYear: true }), { publicationYear: "abc" })).toEqual([
      {
        field: "publicationYear",
        code: "INVALID_TYPE",
        message: "Giá trị không đúng kiểu dữ liệu",
      },
    ]);
  });

  it("keeps the message and field code of a custom refinement", () => {
    const isbn = z.object({
      isbn: z.string().refine((value) => value === "9786041234567", {
        message: "ISBN sai số kiểm tra",
        params: { fieldCode: "INVALID_FORMAT" },
      }),
    });
    expect(errorsFor(isbn, { isbn: "9786041234560" })).toEqual([
      { field: "isbn", code: "INVALID_FORMAT", message: "ISBN sai số kiểm tra" },
    ]);
  });
});
