import { describe, expect, it } from "vitest";

import { checkResultSchema } from "./check-result.schema.js";
import { problemDetailsSchema } from "./problem.schema.js";

describe("problemDetailsSchema", () => {
  it("accepts an error with field errors (api-conventions.md section 5)", () => {
    const problem = {
      type: "about:blank",
      title: "Bad Request",
      status: 400,
      detail: "Dữ liệu không hợp lệ",
      code: "VALIDATION_FAILED",
      errors: [{ field: "email", code: "INVALID_FORMAT", message: "Email không đúng định dạng" }],
    };
    expect(problemDetailsSchema.parse(problem)).toEqual(problem);
  });

  it("rejects a 2xx status: errors are never sent with 200", () => {
    const problem = { type: "about:blank", title: "OK", status: 200, detail: "x", code: "X" };
    expect(problemDetailsSchema.safeParse(problem).success).toBe(false);
  });
});

describe("checkResultSchema", () => {
  it("accepts a 'not eligible' answer with reasons", () => {
    const result = {
      eligible: false,
      reasons: [{ code: "MEMBER_HAS_OVERDUE_ITEMS", message: "Độc giả đang có lượt mượn quá hạn" }],
    };
    expect(checkResultSchema.parse(result)).toEqual(result);
  });

  it("rejects an answer without the explicit eligible field", () => {
    expect(checkResultSchema.safeParse({ reasons: [] }).success).toBe(false);
  });
});
