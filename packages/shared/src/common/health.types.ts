import type { HealthStatus } from "./health.constants.js";

export type HealthResponse = {
  // ERROR when any part below is ERROR
  status: HealthStatus;
  database: HealthStatus;
};
