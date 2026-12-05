import {
  ERROR_CODE,
  type LoanEligibilityResponse,
  loanEligibilityResponseSchema,
} from "@bookshelf/shared";

import type { HttpClient } from "@/lib/api";

type CallOptions = {
  // From TanStack Query, so a call is cancelled when the screen no longer needs it
  signal?: AbortSignal;
};

// Error codes a call can fail with that a screen may handle on its own; pass
// the list to isApiErrorCode to narrow `error.code`. Every other error goes to
// the shared handling (api-conventions.md section 11.4, 11.5).
export const CHECK_LOAN_ELIGIBILITY_ERROR_CODES = [ERROR_CODE.NOT_FOUND] as const;
export type CheckLoanEligibilityErrorCode = (typeof CHECK_LOAN_ELIGIBILITY_ERROR_CODES)[number];

// SDK of the loans module (ADR-0003 section 3). It takes serverHttp or
// browserHttp from its caller and lets every ApiError through unchanged:
// errors are normalized once, in lib/api.
export function createLoansApi(http: HttpClient) {
  return {
    // FR-04-10. A member who cannot borrow is a 200 answer with `reasons`,
    // not an error (api-conventions.md section 4).
    checkLoanEligibility(
      memberId: number,
      { signal }: CallOptions = {},
    ): Promise<LoanEligibilityResponse> {
      return http.request({
        path: `/api/members/${memberId}/loan-eligibility`,
        schema: loanEligibilityResponseSchema,
        signal,
      });
    },
  };
}

export type LoansApi = ReturnType<typeof createLoansApi>;
