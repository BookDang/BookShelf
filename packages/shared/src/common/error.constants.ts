// Error codes shared by every module; docs/architecture/api-conventions.md section 6.
// Business codes of each module live in that module's folder.
export const ERROR_CODE = {
  VALIDATION_FAILED: "VALIDATION_FAILED",
  IDEMPOTENCY_KEY_REQUIRED: "IDEMPOTENCY_KEY_REQUIRED",
  UNAUTHENTICATED: "UNAUTHENTICATED",
  INVALID_CREDENTIALS: "INVALID_CREDENTIALS",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  VERSION_CONFLICT: "VERSION_CONFLICT",
  DUPLICATE_VALUE: "DUPLICATE_VALUE",
  CONCURRENT_UPDATE: "CONCURRENT_UPDATE",
  PAYLOAD_TOO_LARGE: "PAYLOAD_TOO_LARGE",
  IDEMPOTENCY_KEY_REUSED: "IDEMPOTENCY_KEY_REUSED",
  TOO_MANY_LOGIN_ATTEMPTS: "TOO_MANY_LOGIN_ATTEMPTS",
  REQUEST_REJECTED: "REQUEST_REJECTED",
  INTERNAL_ERROR: "INTERNAL_ERROR",
  // Answered by the Next.js gateway when NestJS cannot be reached or is too slow (ADR-0004)
  UPSTREAM_UNAVAILABLE: "UPSTREAM_UNAVAILABLE",
  UPSTREAM_TIMEOUT: "UPSTREAM_TIMEOUT",
} as const;
export type ErrorCode = (typeof ERROR_CODE)[keyof typeof ERROR_CODE];

// Created by the web HTTP clients only; the API never returns them (section 11.2)
export const CLIENT_ERROR_CODE = {
  UNEXPECTED_RESPONSE: "UNEXPECTED_RESPONSE",
  NETWORK_ERROR: "NETWORK_ERROR",
  TIMEOUT: "TIMEOUT",
  REQUEST_CANCELLED: "REQUEST_CANCELLED",
} as const;
export type ClientErrorCode = (typeof CLIENT_ERROR_CODE)[keyof typeof CLIENT_ERROR_CODE];

// Codes of field errors in `errors[]` (section 7)
export const FIELD_ERROR_CODE = {
  REQUIRED: "REQUIRED",
  INVALID_TYPE: "INVALID_TYPE",
  INVALID_FORMAT: "INVALID_FORMAT",
  TOO_SHORT: "TOO_SHORT",
  TOO_LONG: "TOO_LONG",
  TOO_SMALL: "TOO_SMALL",
  TOO_BIG: "TOO_BIG",
  INVALID_OPTION: "INVALID_OPTION",
  ALREADY_EXISTS: "ALREADY_EXISTS",
} as const;
export type FieldErrorCode = (typeof FIELD_ERROR_CODE)[keyof typeof FIELD_ERROR_CODE];

export const PROBLEM_CONTENT_TYPE = "application/problem+json";
