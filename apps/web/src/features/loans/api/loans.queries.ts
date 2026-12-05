import { queryOptions } from "@tanstack/react-query";

import type { LoansApi } from "./loans.api";

// The only place where query keys of the loans module are declared, so a
// Server Component and the browser use the same key (ADR-0003 section 3)
export const loanKeys = {
  all: ["loans"] as const,
  eligibility: (memberId: number) => [...loanKeys.all, "eligibility", memberId] as const,
};

// Query definitions shared by the server and the browser. They take the SDK
// built with serverHttp or browserHttp, and pass the query's signal down so
// TanStack Query can cancel a call nobody waits for.
export const loanQueries = {
  eligibility: (api: LoansApi, memberId: number) =>
    queryOptions({
      queryKey: loanKeys.eligibility(memberId),
      queryFn: ({ signal }) => api.checkLoanEligibility(memberId, { signal }),
    }),
};
