import { z } from "zod";

import { checkResultSchema } from "../common/check-result.schema.js";

// Answer of the loan eligibility check (FR-04-10, api-conventions.md section 4)
export const loanEligibilityResponseSchema = checkResultSchema.extend({
  remainingLoans: z.number().int().nonnegative(),
});
export type LoanEligibilityResponse = z.infer<typeof loanEligibilityResponseSchema>;
