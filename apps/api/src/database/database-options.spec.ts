import { describe, expect, it } from "vitest";

import { createDatabaseOptions, MIGRATIONS_TABLE_NAME } from "@/database/database-options.js";
import { SnakeNamingStrategy } from "@/database/snake-naming.strategy.js";

// Guards the settings ADR-0002 and docs/architecture/database.md require, so a
// later edit cannot turn them off without a failing test
describe("createDatabaseOptions", () => {
  const options = createDatabaseOptions("postgres://user:secret@localhost:5432/bookshelf");

  it("never changes the schema outside migrations", () => {
    expect(options.synchronize).toBe(false);
    expect(options.migrationsRun).toBe(false);
  });

  it("applies pending migrations in one transaction", () => {
    expect(options.migrationsTransactionMode).toBe("all");
  });

  it("keeps the migration history in the table the app has no rights on", () => {
    expect(options.migrationsTableName).toBe(MIGRATIONS_TABLE_NAME);
    expect(MIGRATIONS_TABLE_NAME).toBe("typeorm_migrations");
  });

  it("uses the convention naming strategy", () => {
    expect(options.namingStrategy).toBeInstanceOf(SnakeNamingStrategy);
  });

  it("connects in UTC and does not wait forever for PostgreSQL", () => {
    expect(options.extra).toEqual({ options: "-c TimeZone=UTC" });
    expect(options.connectTimeoutMS).toBe(5000);
  });
});
