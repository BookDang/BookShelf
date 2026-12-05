import { CLIENT_ERROR_CODE, ERROR_CODE, type FieldError } from "@bookshelf/shared";

import { ApiError, isSessionExpired } from "@/lib/api";

import { ERROR_MESSAGES, GENERIC_ERROR_MESSAGE } from "./error-messages";

// What the user can do about the error; the UI draws the matching button
export type ErrorAction =
  | "retry" // send the same call again (network, timeout, 5xx, bad response)
  | "reload" // fetch fresh data first (VERSION_CONFLICT)
  | "sign_in" // the session is gone
  | "none";

// How a screen shows an error (api-conventions.md section 11.5)
export type ErrorPresentation =
  // A cancelled call: the user moved on, so nothing is shown
  | { kind: "silent" }
  // 403 and 404: a page of its own, or a message where the data would be
  | { kind: "forbidden"; message: string }
  | { kind: "not_found"; message: string }
  | {
      kind: "message";
      message: string;
      // Field path → Vietnamese sentence, shown next to each field
      fieldErrors: Record<string, string>;
      action: ErrorAction;
    };

type PresentOptions = {
  // Sentences of the screen for codes it knows better, e.g. a business code
  // of the module; they win over the shared ones and over the API's detail
  messages?: Readonly<Partial<Record<string, string>>>;
};

// The only place that turns an error into what the user sees. It never shows
// the cause, the stack, the request id or a technical code (NFR-07-03).
export function presentError(error: unknown, { messages }: PresentOptions = {}): ErrorPresentation {
  if (!(error instanceof ApiError)) {
    return { kind: "message", message: GENERIC_ERROR_MESSAGE, fieldErrors: {}, action: "retry" };
  }
  if (error.kind === "cancelled") return { kind: "silent" };

  const message = chooseMessage(error, messages);
  if (error.status === 403) return { kind: "forbidden", message };
  if (error.status === 404) return { kind: "not_found", message };

  return {
    kind: "message",
    message,
    fieldErrors: toFieldErrorMap(error.fieldErrors),
    action: chooseAction(error),
  };
}

// The screen's sentence, then the shared one, then the API's Vietnamese
// detail, then a generic sentence (api-conventions.md section 11.5)
function chooseMessage(error: ApiError, messages: PresentOptions["messages"]): string {
  const own = messages?.[error.code] ?? ERROR_MESSAGES[error.code];
  if (own) return own;
  // Only a problem response carries a sentence meant for the user
  if (error.kind === "http" && !isClientCode(error.code)) return error.message;
  return GENERIC_ERROR_MESSAGE;
}

function chooseAction(error: ApiError): ErrorAction {
  if (isSessionExpired(error)) return "sign_in";
  if (error.code === ERROR_CODE.VERSION_CONFLICT) return "reload";
  switch (error.kind) {
    case "network":
    case "timeout":
    case "invalid_response":
      return "retry";
    case "http":
      return error.status !== null && error.status >= 500 ? "retry" : "none";
    default:
      return "none";
  }
}

const CLIENT_CODES: ReadonlySet<string> = new Set(Object.values(CLIENT_ERROR_CODE));
function isClientCode(code: string): boolean {
  return CLIENT_CODES.has(code);
}

// The first error of each field wins: one sentence per field is enough
export function toFieldErrorMap(fieldErrors: readonly FieldError[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const { field, message } of fieldErrors) {
    map[field] ??= message;
  }
  return map;
}
