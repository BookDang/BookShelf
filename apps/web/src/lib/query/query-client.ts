import { MutationCache, QueryCache, QueryClient } from "@tanstack/react-query";

import { type ApiError, isSessionExpired } from "@/lib/api";

import { queryRetryDelay, shouldRetryQuery } from "./retry";

// Every failed call reaches TanStack Query as an ApiError (ADR-0003 section 2)
declare module "@tanstack/react-query" {
  interface Register {
    defaultError: ApiError;
  }
}

// ADR-0003 section 3.1
export const QUERY_STALE_TIME_MS = 30_000;

type BrowserQueryClientOptions = {
  // Sends the user to the sign-in page; called once, after the cache is cleared
  onSessionExpired: () => void;
};

// The one QueryClient of a browser tab (ADR-0003 section 3.1).
// - Queries retry network, timeout and 5xx failures (api-conventions.md 11.3).
// - Mutations never retry on their own: a write sent twice could borrow or
//   return twice (NFR-04-02). A screen resends only on the user's request,
//   with the same Idempotency-Key.
// - A lost session clears every cached answer, since a library counter is
//   shared by several people, then signs the user in again (section 11.4).
export function createBrowserQueryClient({
  onSessionExpired,
}: BrowserQueryClientOptions): QueryClient {
  let hasSessionExpired = false;
  const handleError = (error: unknown) => {
    if (hasSessionExpired || !isSessionExpired(error)) return;
    hasSessionExpired = true;
    queryClient.clear();
    onSessionExpired();
  };

  const queryClient = new QueryClient({
    queryCache: new QueryCache({ onError: handleError }),
    mutationCache: new MutationCache({ onError: handleError }),
    defaultOptions: {
      queries: {
        staleTime: QUERY_STALE_TIME_MS,
        retry: shouldRetryQuery,
        retryDelay: queryRetryDelay,
      },
      mutations: { retry: false },
    },
  });
  return queryClient;
}

// For Server Components: create one per request and never share it, so one
// user's data cannot reach another (ADR-0003 section 7). The server does not
// retry: the page would wait, and the browser retries after hydration.
export function createServerQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: QUERY_STALE_TIME_MS, retry: false },
      mutations: { retry: false },
    },
  });
}
