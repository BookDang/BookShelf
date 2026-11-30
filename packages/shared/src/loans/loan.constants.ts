// Business codes of the loan eligibility check (FR-04-10). A preview returns
// them as `reasons` of a 200 answer; confirming a loan that breaks one of them
// is refused with 422 and the same code (api-conventions.md sections 4 and 6).
export const LOAN_ERROR_CODE = {
  MEMBER_NOT_ACTIVE: "MEMBER_NOT_ACTIVE",
  MEMBER_HAS_OVERDUE_ITEMS: "MEMBER_HAS_OVERDUE_ITEMS",
  LOAN_LIMIT_EXCEEDED: "LOAN_LIMIT_EXCEEDED",
} as const;
export type LoanErrorCode = (typeof LOAN_ERROR_CODE)[keyof typeof LOAN_ERROR_CODE];
