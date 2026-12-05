import { toNestErrors } from "@hookform/resolvers";
import type { FieldError, FieldValues, Resolver } from "react-hook-form";
import type { z } from "zod";

import { toFieldErrors } from "@bookshelf/shared";

// React Hook Form resolver for a schema of packages/shared (ADR-0005 section 3).
// It reads the Zod issues through toFieldErrors, the function the API uses for
// its `errors[]`, so the form and the API show the same Vietnamese sentence for
// the same mistake. (zodResolver would show the English messages of Zod.)
export function sharedSchemaResolver<TInput extends FieldValues, TOutput extends FieldValues>(
  schema: z.ZodType<TOutput, TInput>,
): Resolver<TInput, unknown, TOutput> {
  return async (values, _context, options) => {
    const result = await schema.safeParseAsync(values);
    if (result.success) return { values: result.data, errors: {} };

    const errors: Record<string, FieldError> = {};
    for (const { field, code, message } of toFieldErrors(result.error, values)) {
      errors[field] ??= { type: code, message };
    }
    return { values: {}, errors: toNestErrors(errors, options) };
  };
}
