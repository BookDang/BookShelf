import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";

import { CommonModule } from "@/common/common.module.js";
import { DatabaseModule } from "@/database/database.module.js";

@Module({
  imports: [
    // Reads apps/api/.env locally; servers set real environment variables (NFR-06-06)
    ConfigModule.forRoot({ isGlobal: true }),
    DatabaseModule,
    CommonModule,
  ],
})
export class AppModule {}
