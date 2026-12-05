import { Module } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { TypeOrmModule } from "@nestjs/typeorm";

import { createDatabaseOptions } from "@/database/database-options.js";
import { resolveDatabaseUrl } from "@/database/database-url.js";

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        // The app connects as bookshelf_app, which cannot change the schema
        ...createDatabaseOptions(
          resolveDatabaseUrl(
            config.getOrThrow<string>("DATABASE_URL"),
            config.get<string>("DATABASE_PASSWORD_FILE"),
            "DATABASE_URL",
          ),
        ),
        // Each module still registers its entities with forFeature() (ADR-0002)
        autoLoadEntities: true,
      }),
    }),
  ],
})
export class DatabaseModule {}
