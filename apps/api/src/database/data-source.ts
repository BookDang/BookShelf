// Data source for the TypeORM CLI. It runs on the build output (dist/), because
// Node cannot load decorators from TypeScript sources directly.
import "reflect-metadata";

import { join } from "node:path";

import { DataSource } from "typeorm";

import { createDatabaseOptions } from "@/database/database-options.js";
import { resolveDatabaseUrl } from "@/database/database-url.js";

loadLocalEnvFile();

const url = process.env.DATABASE_MIGRATOR_URL;
if (!url) {
  throw new Error("DATABASE_MIGRATOR_URL is not set (see apps/api/.env.example)");
}

export const dataSource = new DataSource({
  // Migrations run as bookshelf_migrator, the schema owner (database.md section 6)
  ...createDatabaseOptions(
    resolveDatabaseUrl(url, process.env.DATABASE_MIGRATOR_PASSWORD_FILE, "DATABASE_MIGRATOR_URL"),
  ),
  entities: [toGlob(import.meta.dirname, "..", "**", "*.entity.js")],
  migrations: [toGlob(import.meta.dirname, "migrations", "*.js")],
});

// Locally the URL comes from apps/api/.env; on servers it is set in the environment
function loadLocalEnvFile(): void {
  try {
    process.loadEnvFile(".env");
  } catch {
    // No .env file: rely on the environment
  }
}

// TypeORM globs need forward slashes, also on Windows
function toGlob(...segments: string[]): string {
  return join(...segments).replaceAll("\\", "/");
}
