import { ApiError } from "@/lib/api";

// docs/architecture/api-conventions.md section 11.3
export const MAX_QUERY_RETRIES = 2;

// Only failures that may pass on their own are retried: the network, a slow
// API, a 5xx (including the gateway's 502 and 504). A 4xx, a response that
// breaks the schema or a cancelled call gives the same result again.
export function isRetryableError(error: unknown): boolean {
  if (!(error instanceof ApiError)) return false;
  switch (error.kind) {
    case "network":
    case "timeout":
      return true;
    case "http":
      return error.status !== null && error.status >= 500;
    default:
      return false;
  }
}

// TanStack Query passes 0 for the first failure, so this allows two retries
export function shouldRetryQuery(failureCount: number, error: unknown): boolean {
  return failureCount < MAX_QUERY_RETRIES && isRetryableError(error);
}

// 1 second before the first retry, 2 seconds before the second
export function queryRetryDelay(failureCount: number): number {
  return 1000 * 2 ** failureCount;
}
