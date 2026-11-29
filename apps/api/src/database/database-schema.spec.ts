import { DataSource } from "typeorm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { createDatabaseOptions } from "@/database/database-options.js";

// Checks the migrated schema through the app account, as the app sees it. CI
// migrates an empty PostgreSQL first; locally this needs apps/api/.env and the
// database from #17, otherwise the suite is skipped.
loadLocalEnvFile();
const url = process.env.DATABASE_URL ?? "";
const PERMISSION_DENIED = { driverError: { code: "42501" } };

describe.skipIf(url === "")("migrated database, as bookshelf_app", () => {
  let dataSource: DataSource;

  beforeAll(async () => {
    dataSource = await new DataSource(createDatabaseOptions(url)).initialize();
  });

  afterAll(async () => {
    await dataSource.destroy();
  });

  // Runs one statement in a transaction that is always rolled back, so the
  // tests leave no rows behind
  async function runAndRollBack(sql: string, parameters: unknown[] = []): Promise<unknown> {
    const runner = dataSource.createQueryRunner();
    await runner.startTransaction();
    try {
      return await runner.query(sql, parameters);
    } finally {
      await runner.rollbackTransaction();
      await runner.release();
    }
  }

  it("finds 'Đắc Nhân Tâm' when searching 'dac nhan tam' (database.md section 5)", async () => {
    const rows = await dataSource.query<{ matches: boolean }[]>(
      `SELECT normalize_search_text($1) LIKE '%' || normalize_search_text($2) || '%' AS matches`,
      ["Đắc Nhân Tâm", "dac nhan tam"],
    );
    expect(rows[0]?.matches).toBe(true);
  });

  it("can add audit log entries but not change or delete them (NFR-05-08)", async () => {
    await expect(
      runAndRollBack(`INSERT INTO audit_logs (action, entity_type) VALUES ('TEST', 'accounts')`),
    ).resolves.toBeDefined();
    await expect(runAndRollBack(`UPDATE audit_logs SET action = 'CHANGED'`)).rejects.toMatchObject(
      PERMISSION_DENIED,
    );
    await expect(runAndRollBack(`DELETE FROM audit_logs`)).rejects.toMatchObject(PERMISSION_DENIED);
  });

  it("cannot read the migration history or change the schema (database.md section 6)", async () => {
    await expect(runAndRollBack(`SELECT * FROM typeorm_migrations`)).rejects.toMatchObject(
      PERMISSION_DENIED,
    );
    await expect(runAndRollBack(`CREATE TABLE app_must_not_create (id int)`)).rejects.toMatchObject(
      PERMISSION_DENIED,
    );
  });
});

function loadLocalEnvFile(): void {
  try {
    process.loadEnvFile(".env");
  } catch {
    // No .env file: rely on the environment (CI)
  }
}
