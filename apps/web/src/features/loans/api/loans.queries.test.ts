import { QueryClient } from "@tanstack/react-query";
import { describe, expect, expectTypeOf, it, vi } from "vitest";

import type { LoanEligibilityResponse } from "@bookshelf/shared";

import type { LoansApi } from "./loans.api";
import { loanKeys, loanQueries } from "./loans.queries";

const ELIGIBLE: LoanEligibilityResponse = { eligible: true, reasons: [], remainingLoans: 5 };

function fakeApi(answer: (signal: AbortSignal | undefined) => Promise<LoanEligibilityResponse>) {
  const checkLoanEligibility = vi.fn<LoansApi["checkLoanEligibility"]>((_, options) =>
    answer(options?.signal),
  );
  return { api: { checkLoanEligibility } satisfies LoansApi, checkLoanEligibility };
}

describe("loanKeys", () => {
  it("nests every key under the module key, so the module can be refreshed at once", () => {
    expect(loanKeys.eligibility(12)).toEqual(["loans", "eligibility", 12]);
    expect(loanKeys.eligibility(12).slice(0, 1)).toEqual(loanKeys.all);
  });
});

describe("loanQueries.eligibility", () => {
  it("fetches with the eligibility key and types the data", async () => {
    const queryClient = new QueryClient();
    const { api, checkLoanEligibility } = fakeApi(() => Promise.resolve(ELIGIBLE));
    const query = loanQueries.eligibility(api, 12);

    await expect(queryClient.fetchQuery(query)).resolves.toEqual(ELIGIBLE);
    expect(query.queryKey).toEqual(loanKeys.eligibility(12));
    expect(queryClient.getQueryData(query.queryKey)).toEqual(ELIGIBLE);
    expectTypeOf(queryClient.getQueryData(query.queryKey)).toEqualTypeOf<
      LoanEligibilityResponse | undefined
    >();
    const [memberId, options] = checkLoanEligibility.mock.calls[0] ?? [];
    expect(memberId).toBe(12);
    expect(options?.signal).toBeInstanceOf(AbortSignal);
  });

  it("passes the query signal down, so cancelling the query aborts the call", async () => {
    const queryClient = new QueryClient();
    let received: AbortSignal | undefined;
    const { api } = fakeApi((signal) => {
      received = signal;
      return new Promise(() => {});
    });

    void queryClient.prefetchQuery(loanQueries.eligibility(api, 12));
    await vi.waitFor(() => expect(received).toBeDefined());
    await queryClient.cancelQueries({ queryKey: loanKeys.eligibility(12) });

    expect(received?.aborted).toBe(true);
  });
});
