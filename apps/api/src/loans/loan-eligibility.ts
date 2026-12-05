import {
  LOAN_ERROR_CODE,
  type LoanEligibilityReason,
  type LoanEligibilityResponse,
  MEMBER_STATUS,
  type MemberStatus,
} from "@bookshelf/shared";

type LoanEligibilityInput = {
  memberStatus: MemberStatus;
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
}: LoanEligibilityInput): LoanEligibilityResponse {
  const remainingLoans = Math.max(0, maxActiveLoans - activeLoanCount);
  const reasons: LoanEligibilityReason[] = [];

  if (memberStatus !== MEMBER_STATUS.ACTIVE) {
    reasons.push({
      code: LOAN_ERROR_CODE.MEMBER_NOT_ACTIVE,
      message:
        memberStatus === MEMBER_STATUS.SUSPENDED
          ? "Độc giả đang bị đình chỉ"
          : "Tư cách thành viên của độc giả đã hết hiệu lực",
    });
  }

  if (overdueLoanCount > 0) {
    reasons.push({
      code: LOAN_ERROR_CODE.MEMBER_HAS_OVERDUE_ITEMS,
      message: `Độc giả đang có ${overdueLoanCount} lượt mượn quá hạn`,
    });
  }

  if (requestedCopyCount > remainingLoans) {
    reasons.push({
      code: LOAN_ERROR_CODE.LOAN_LIMIT_EXCEEDED,
      message: `Độc giả còn được mượn tối đa ${remainingLoans} bản sách theo giới hạn hiện hành`,
    });
  }

  return { eligible: reasons.length === 0, reasons, remainingLoans };
}
