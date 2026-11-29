import type { LoanEligibility, Reason } from "@bookshelf/shared";

type LoanEligibilityInput = {
  memberStatus: "ACTIVE" | "SUSPENDED" | "EXPIRED";
  activeLoanCount: number;
  overdueLoanCount: number;
  maxActiveLoans: number;
  requestedCopyCount?: number;
};

// Pass the full cart size when confirming a loan. A preview checks whether
// the member can borrow at least one copy.
export function checkLoanEligibility({
  memberStatus,
  activeLoanCount,
  overdueLoanCount,
  maxActiveLoans,
  requestedCopyCount = 1,
}: LoanEligibilityInput): LoanEligibility {
  const remainingLoans = Math.max(0, maxActiveLoans - activeLoanCount);
  const reasons: Reason[] = [];

  if (memberStatus !== "ACTIVE") {
    reasons.push({
      code: "MEMBER_NOT_ACTIVE",
      message:
        memberStatus === "SUSPENDED"
          ? "Độc giả đang bị đình chỉ"
          : "Tư cách thành viên của độc giả đã hết hiệu lực",
    });
  }

  if (overdueLoanCount > 0) {
    reasons.push({
      code: "MEMBER_HAS_OVERDUE_ITEMS",
      message: `Độc giả đang có ${overdueLoanCount} lượt mượn quá hạn`,
    });
  }

  if (requestedCopyCount > remainingLoans) {
    reasons.push({
      code: "LOAN_LIMIT_EXCEEDED",
      message: `Độc giả còn được mượn tối đa ${remainingLoans} bản sách theo giới hạn hiện hành`,
    });
  }

  return { eligible: reasons.length === 0, reasons, remainingLoans };
}
