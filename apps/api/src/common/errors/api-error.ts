import { HttpException } from "@nestjs/common";

import type { FieldError } from "@bookshelf/shared";

// An error the API answers on purpose: the filter turns it into the error body
// of docs/architecture/api-conventions.md section 5. `detail` is the Vietnamese
// sentence shown to the user.
export class ApiError extends HttpException {
  constructor(
    status: number,
    readonly code: string,
    readonly detail: string,
    readonly fieldErrors?: FieldError[],
  ) {
    super(detail, status);
  }
}
