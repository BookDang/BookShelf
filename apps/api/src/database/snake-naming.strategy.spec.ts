import { describe, expect, it } from "vitest";

import { SnakeNamingStrategy, toSnakeCase } from "./snake-naming.strategy.js";

describe("SnakeNamingStrategy", () => {
  const strategy = new SnakeNamingStrategy();

  it("converts camelCase to snake_case", () => {
    expect(toSnakeCase("isOverdueOnReturn")).toBe("is_overdue_on_return");
    expect(toSnakeCase("copyId")).toBe("copy_id");
    expect(toSnakeCase("HTTPStatus")).toBe("http_status");
  });

  it("keeps the table name given in @Entity and requires one", () => {
    expect(strategy.tableName("Copy", "copies")).toBe("copies");
    expect(() => strategy.tableName("Copy", undefined)).toThrow(/Name the table of Copy/);
  });

  it("names columns in snake_case unless a name is given", () => {
    expect(strategy.columnName("lastActivityAt", undefined, [])).toBe("last_activity_at");
    expect(strategy.columnName("legacyCatalogNumber", "legacy_catalog_no", [])).toBe(
      "legacy_catalog_no",
    );
  });

  it("names role foreign keys <role>_<table-singular>_id (DB8)", () => {
    expect(strategy.joinColumnName("changedByAccount", "id")).toBe("changed_by_account_id");
    expect(strategy.joinColumnName("member", "id")).toBe("member_id");
  });

  it("names join tables in alphabetical order", () => {
    expect(strategy.joinTableName("titles", "authors")).toBe("authors_titles");
  });

  it("requires join table columns to be named in @JoinTable", () => {
    expect(() => strategy.joinTableColumnName("titles")).toThrow(
      /Name the join table columns for titles/,
    );
    expect(() => strategy.joinTableInverseColumnName("authors")).toThrow(
      /Name the join table columns for authors/,
    );
  });

  it("gives constraints the convention prefixes", () => {
    expect(strategy.primaryKeyName("loans")).toBe("pk_loans");
    expect(strategy.foreignKeyName("loan_items", ["copy_id"])).toBe("fk_loan_items_copy_id");
    expect(strategy.uniqueConstraintName("public.copies", ["copy_code"])).toBe(
      "uq_copies_copy_code",
    );
    expect(strategy.indexName("sessions", ["account_id"])).toBe("idx_sessions_account_id");
  });

  it("requires CHECK constraints to be named", () => {
    expect(() => strategy.checkConstraintName("copies", `"status" IN ('AVAILABLE')`)).toThrow(
      /Name the CHECK constraint on copies/,
    );
  });
});
