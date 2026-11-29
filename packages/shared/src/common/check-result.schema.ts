import { z } from "zod";

// A "not eligible" answer is a valid 200 response, not an error
// (api-conventions.md section 4): the web must read `eligible` and `reasons`.
export const reasonSchema = z.object({
  code: z.string(),
  // Vietnamese sentence shown to the user
  message: z.string(),
});
export type Reason = z.infer<typeof reasonSchema>;

export const checkResultSchema = z.object({
  eligible: z.boolean(),
  // Empty when eligible
  reasons: z.array(reasonSchema),
});
export type CheckResult = z.infer<typeof checkResultSchema>;

export const loanEligibilitySchema = checkResultSchema.extend({
  remainingLoans: z.number().int().nonnegative(),
});
export type LoanEligibility = z.infer<typeof loanEligibilitySchema>;

// Added to a successful response when the action went ahead with warnings
// (for example a loan transferred to a member who is not eligible — BR-05-19)
export const warningsSchema = z.array(reasonSchema);
