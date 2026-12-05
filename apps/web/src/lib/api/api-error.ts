import type { FieldError } from "@bookshelf/shared";

// docs/architecture/api-conventions.md section 11.2
export type ApiErrorKind = "http" | "network" | "timeout" | "cancelled" | "invalid_response";

type ApiErrorInit = {
  kind: ApiErrorKind;
  // HTTP status for kind "http", null otherwise
  status?: number | null;
  code: string;
  // The Vietnamese `detail` of an API error; for errors the web creates, an
  // English description for logs that is never shown (api-conventions.md 11.2)
  message: string;
  fieldErrors?: FieldError[];
  requestId?: string | null;
  // The API path that was called, e.g. /api/loans/12; null when unknown
  path?: string | null;
  // The original error, for logs only; never shown to the user (NFR-07-03)
  cause?: unknown;
};

// Every failed API call ends as an ApiError, whatever went wrong, so the layers
// above handle one shape (ADR-0003 section 2)
export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number | null;
  readonly code: string;
  readonly fieldErrors: FieldError[];
  readonly requestId: string | null;
  readonly path: string | null;

  constructor(init: ApiErrorInit) {
    super(init.message, { cause: init.cause });
    this.name = "ApiError";
    this.kind = init.kind;
    this.status = init.status ?? null;
    this.code = init.code;
    this.fieldErrors = init.fieldErrors ?? [];
    this.requestId = init.requestId ?? null;
    this.path = init.path ?? null;
  }
}

// Endpoints whose 401 is an answer for the screen (wrong password, expired
// activation link), not a lost session (api-conventions.md section 11.4)
const AUTH_PATH_PREFIX = "/api/auth/";

// A 401 outside /api/auth/*: the session is gone, so the user must sign in
// again. serverHttp redirects while rendering; in the browser TanStack Query
// clears the cache and redirects (ADR-0003 section 5).
// Not a type guard on purpose: `false` does not mean "not an ApiError".
export function isSessionExpired(error: unknown): boolean {
  return (
    error instanceof ApiError &&
    error.status === 401 &&
    !(error.path ?? "").startsWith(AUTH_PATH_PREFIX)
  );
}

// TypeScript cannot type what a call throws, so callers narrow at the catch:
// true only for an ApiError whose code is one of `codes`, and `error.code` is
// then typed as that union (ADR-0003 section 2). Pass the code constants from
// @bookshelf/shared, e.g. [LOAN_ERROR_CODE.LOAN_LIMIT_EXCEEDED], so a mistyped
// code fails type checking.
export function isApiErrorCode<const TCode extends string>(
  error: unknown,
  codes: readonly TCode[],
): error is ApiError & { readonly code: TCode } {
  return error instanceof ApiError && (codes as readonly string[]).includes(error.code);
}
