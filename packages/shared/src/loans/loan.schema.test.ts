import { describe, expect, expectTypeOf, it } from "vitest";

import { type LoanErrorCode } from "./loan.constants.js";
import { type LoanEligibilityResponse, loanEligibilityResponseSchema } from "./loan.schema.js";

describe("loanEligibilityResponseSchema", () => {
  it("accepts a 'not eligible' answer with loan business codes", () => {
    const result = {
      eligible: false,
      reasons: [{ code: "MEMBER_HAS_OVERDUE_ITEMS", message: "Độc giả đang có lượt mượn quá hạn" }],
      remainingLoans: 3,
    };

    expect(loanEligibilityResponseSchema.parse(result)).toEqual(result);
  });

  it("rejects a reason code that is not a loan business code", () => {
    const result = {
      eligible: false,
      reasons: [{ code: "SOMETHING_NEW", message: "x" }],
      remainingLoans: 3,
    };

    expect(loanEligibilityResponseSchema.safeParse(result).success).toBe(false);
  });

  it("types reason codes as loan business codes", () => {
    expectTypeOf<
      LoanEligibilityResponse["reasons"][number]["code"]
    >().toEqualTypeOf<LoanErrorCode>();
  });
});
