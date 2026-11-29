import { z } from "zod";

// Error body, RFC 9457 plus `code` and `errors` (api-conventions.md section 5)
export const fieldErrorSchema = z.object({
  // Dotted path of the field in the request, array indexes from 0: "items.1.copyCode"
  field: z.string(),
  code: z.string(),
  message: z.string(),
});
export type FieldError = z.infer<typeof fieldErrorSchema>;

export const problemDetailsSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.int().min(400).max(599),
  // Vietnamese sentence shown to the user
  detail: z.string(),
  code: z.string(),
  errors: z.array(fieldErrorSchema).optional(),
});
export type ProblemDetails = z.infer<typeof problemDetailsSchema>;
