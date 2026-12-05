import { describe } from "vitest";

// Test-only helpers (docs/testing/test-plan.md section 3.2); excluded from the build.

// URL of the migrated PostgreSQL for integration tests, as the app account.
// Locally it comes from apps/api/.env and the database of #17; CI sets it.
export function readTestDatabaseUrl(): string {
  try {
    process.loadEnvFile(".env");
  } catch {
    // No .env file: rely on the environment (CI)
  }
  return process.env.DATABASE_URL ?? "";
}

// describe() for tests that need PostgreSQL. Without a database they are
// skipped on a developer machine, but fail in CI, so the integration level
// can never disappear from CI without anyone noticing.
export function describeWithDatabase(name: string, suite: (databaseUrl: string) => void): void {
  const databaseUrl = readTestDatabaseUrl();
  if (databaseUrl === "" && process.env.CI) {
    throw new Error(`DATABASE_URL is required in CI for the integration tests "${name}"`);
  }
  describe.skipIf(databaseUrl === "")(name, () => {
    suite(databaseUrl);
  });
}
