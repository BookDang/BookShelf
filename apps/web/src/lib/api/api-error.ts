import type { FieldError } from "@bookshelf/shared";

// Every failed API call ends as an ApiError (docs/architecture/api-conventions.md
// section 11). `detail` is the Vietnamese sentence to show; `fieldErrors` go next
// to their form fields.
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly detail: string,
    readonly fieldErrors: FieldError[] = [],
  ) {
    super(detail);
    this.name = "ApiError";
  }
}
