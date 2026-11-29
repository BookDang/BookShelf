import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { DataSource } from "typeorm";

import { HEALTH_STATUS, type HealthResponse } from "@bookshelf/shared";

// A hung database must still give monitoring a quick answer
export const HEALTH_CHECK_TIMEOUT_MS = 3000;

// Reports whether the app and PostgreSQL are working (overview 5.4, NFR-09-03)
@Controller("health")
export class HealthController {
  constructor(private readonly dataSource: DataSource) {}

  @Get()
  async check(): Promise<HealthResponse> {
    try {
      await withTimeout(this.dataSource.query("SELECT 1"), HEALTH_CHECK_TIMEOUT_MS);
    } catch {
      // 503 so monitoring and the process manager can tell from the status code alone
      throw new ServiceUnavailableException({
        status: HEALTH_STATUS.ERROR,
        database: HEALTH_STATUS.ERROR,
      } satisfies HealthResponse);
    }
    return { status: HEALTH_STATUS.OK, database: HEALTH_STATUS.OK };
  }
}

async function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`Timed out after ${timeoutMs} ms`)), timeoutMs);
  });
  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(timer);
  }
}
