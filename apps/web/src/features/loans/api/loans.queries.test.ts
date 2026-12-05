import { describe, expect, it, vi } from "vitest";

import type { LoansApi } from "./loans.api";
import { loanKeys, loanQueries } from "./loans.queries";

describe("loanKeys", () => {
  it("nests every key under the module key, so the module can be refreshed at once", () => {
    expect(loanKeys.eligibility(12)).toEqual(["loans", "eligibility", 12]);
    expect(loanKeys.eligibility(12).slice(0, 1)).toEqual(loanKeys.all);
  });
});

describe("loanQueries.eligibility", () => {
  it("uses the eligibility key and passes the query signal to the SDK", async () => {
    const checkLoanEligibility = vi.fn<LoansApi["checkLoanEligibility"]>(() =>
      Promise.resolve({ eligible: true, reasons: [], remainingLoans: 5 }),
    );
    const signal = new AbortController().signal;

    const query = loanQueries.eligibility({ checkLoanEligibility }, 12);

    expect(query.queryKey).toEqual(loanKeys.eligibility(12));
    await expect(query.queryFn({ signal })).resolves.toMatchObject({ eligible: true });
    expect(checkLoanEligibility).toHaveBeenCalledWith(12, { signal });
  });
});
