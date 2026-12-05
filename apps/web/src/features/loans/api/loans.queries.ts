import type { LoansApi } from "./loans.api";

// The only place where query keys of the loans module are declared, so a
// Server Component and the browser use the same key (ADR-0003 section 3)
export const loanKeys = {
  all: ["loans"] as const,
  eligibility: (memberId: number) => [...loanKeys.all, "eligibility", memberId] as const,
};

// Query definitions shared by the server and the browser. They take the SDK
// built with serverHttp or browserHttp. #48 wraps them in queryOptions() once
// TanStack Query is installed.
export const loanQueries = {
  eligibility: (api: LoansApi, memberId: number) => ({
    queryKey: loanKeys.eligibility(memberId),
    queryFn: ({ signal }: { signal: AbortSignal }) =>
      api.checkLoanEligibility(memberId, { signal }),
  }),
};
