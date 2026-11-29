// Business Rules sections 2.2 and 2.4
export const ROLE = {
  ADMIN: "ADMIN",
  LIBRARIAN: "LIBRARIAN",
  MEMBER: "MEMBER",
} as const;
export type Role = (typeof ROLE)[keyof typeof ROLE];

export const ACCOUNT_STATUS = {
  PENDING_ACTIVATION: "PENDING_ACTIVATION",
  ACTIVE: "ACTIVE",
  LOCKED: "LOCKED",
} as const;
export type AccountStatus = (typeof ACCOUNT_STATUS)[keyof typeof ACCOUNT_STATUS];
