export const OUTBOX_EMAIL_STATUS = {
  PENDING: "PENDING",
  SENT: "SENT",
  FAILED: "FAILED",
} as const;
export type OutboxEmailStatus = (typeof OUTBOX_EMAIL_STATUS)[keyof typeof OUTBOX_EMAIL_STATUS];
