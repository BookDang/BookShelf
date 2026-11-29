import type { PostgresDataSourceOptions } from "typeorm/driver/postgres/PostgresDataSourceOptions.js";

import { SnakeNamingStrategy } from "@/database/snake-naming.strategy.js";

// docs/architecture/database.md section 6: the app has no access to this table
export const MIGRATIONS_TABLE_NAME = "typeorm_migrations";

// Settings shared by the Nest app and the TypeORM CLI (ADR-0002)
export function createDatabaseOptions(url: string): PostgresDataSourceOptions {
  return {
    type: "postgres",
    url,
    namingStrategy: new SnakeNamingStrategy(),
    // Schema changes only go through migrations, in every environment
    synchronize: false,
    migrationsRun: false,
    migrationsTableName: MIGRATIONS_TABLE_NAME,
    // Pending migrations are applied together or not at all
    migrationsTransactionMode: "all",
    // pg waits forever by default; fail fast when PostgreSQL hangs
    connectTimeoutMS: 5000,
    // Business dates are computed in UTC+7 by the services (database.md DB2)
    extra: { options: "-c TimeZone=UTC" },
  };
}
