import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { AuditLog } from "./entities/audit-log.entity.js";
import { HealthController } from "./health/health.controller.js";

@Module({
  // Every entity is registered by the module that owns it (ADR-0002)
  imports: [TypeOrmModule.forFeature([AuditLog])],
  controllers: [HealthController],
})
export class CommonModule {}
