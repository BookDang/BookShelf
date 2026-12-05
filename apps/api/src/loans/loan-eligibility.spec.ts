import { describe, expect, it } from "vitest";

import { loanEligibilityResponseSchema } from "@bookshelf/shared";

import { checkLoanEligibility } from "@/loans/loan-eligibility.js";

describe("checkLoanEligibility", () => {
  const member = {
    memberStatus: "ACTIVE",
    activeLoanCount: 3,
    overdueLoanCount: 0,
    maxActiveLoans: 5,
  } as const;

  it("allows a preview and a cart that fills the remaining capacity", () => {
    const expected = { eligible: true, reasons: [], remainingLoans: 2 };
    expect(loanEligibilityResponseSchema.parse(checkLoanEligibility(member))).toEqual(expected);
    expect(checkLoanEligibility({ ...member, requestedCopyCount: 2 })).toEqual(expected);
  });

  it("BR-05-05: rejects a cart larger than the remaining capacity", () => {
    expect(checkLoanEligibility({ ...member, requestedCopyCount: 3 })).toMatchObject({
      eligible: false,
      remainingLoans: 2,
      reasons: [{ code: "LOAN_LIMIT_EXCEEDED" }],
    });
  });

  it.each(["SUSPENDED", "EXPIRED"] as const)("reports every blocker for %s members", (status) => {
    const result = checkLoanEligibility({
      ...member,
      memberStatus: status,
      activeLoanCount: 6,
      overdueLoanCount: 2,
    });

    expect(result.eligible).toBe(false);
    expect(result.remainingLoans).toBe(0);
    expect(result.reasons.map(({ code }) => code)).toEqual([
      "MEMBER_NOT_ACTIVE",
      "MEMBER_HAS_OVERDUE_ITEMS",
      "LOAN_LIMIT_EXCEEDED",
    ]);
  });
});
