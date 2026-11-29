export const AUTH_TOKEN_PURPOSE = {
  ACTIVATION: "ACTIVATION",
  PASSWORD_RESET: "PASSWORD_RESET",
} as const;
export type AuthTokenPurpose = (typeof AUTH_TOKEN_PURPOSE)[keyof typeof AUTH_TOKEN_PURPOSE];
