import { Controller, Get } from "@nestjs/common";

import { HEALTH_STATUS, type HealthResponse } from "@bookshelf/shared";

@Controller("health")
export class HealthController {
  // TODO(#14): also check the PostgreSQL connection (overview section 5.4, NFR-09-03)
  @Get()
  check(): HealthResponse {
    return { status: HEALTH_STATUS.OK };
  }
}
