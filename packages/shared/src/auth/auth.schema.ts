import { z } from "zod";

import { ROLE } from "./account.constants.js";

// Sign-in form and POST /api/auth/login (FR-01-01, functional requirements section 4.2). The email is
// trimmed (GEN-02) and compared without case. The password is taken exactly as
// typed: spaces may be part of it, and the password policy (NFR-05-02) applies
// when it is set, not when signing in.
export const loginRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1)
    .max(254)
    .pipe(z.email())
    .transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(256),
});
export type LoginRequest = z.input<typeof loginRequestSchema>;
export type LoginCommand = z.output<typeof loginRequestSchema>;

// The signed-in account: answer of GET /api/me and of a successful sign-in
// (overview section 5.3, rule 7). Staff accounts have a name; a member's name
// lives in the member profile, so it may be missing here.
export const currentUserSchema = z.object({
  id: z.number().int().positive(),
  email: z.string(),
  fullName: z.string().nullable(),
  role: z.enum(ROLE),
});
export type CurrentUser = z.infer<typeof currentUserSchema>;
