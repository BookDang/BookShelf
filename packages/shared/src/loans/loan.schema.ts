import { z } from "zod";

import { checkResultSchema, reasonSchema } from "../common/check-result.schema.js";
import { LOAN_ERROR_CODE } from "./loan.constants.js";

// A reason of the eligibility check carries one of the loan business codes.
// API and web are deployed together, so a code the web does not know is a
// broken contract and the response fails as invalid_response
// (api-conventions.md section 11.2).
export const loanEligibilityReasonSchema = reasonSchema.extend({
  code: z.enum(LOAN_ERROR_CODE),
});
export type LoanEligibilityReason = z.infer<typeof loanEligibilityReasonSchema>;

// Answer of the loan eligibility check (FR-04-10, api-conventions.md section 4)
export const loanEligibilityResponseSchema = checkResultSchema.extend({
  reasons: z.array(loanEligibilityReasonSchema),
  remainingLoans: z.number().int().nonnegative(),
});
export type LoanEligibilityResponse = z.infer<typeof loanEligibilityResponseSchema>;
