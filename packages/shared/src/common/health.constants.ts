export const HEALTH_STATUS = {
  OK: "OK",
  ERROR: "ERROR",
} as const;
export type HealthStatus = (typeof HEALTH_STATUS)[keyof typeof HEALTH_STATUS];
