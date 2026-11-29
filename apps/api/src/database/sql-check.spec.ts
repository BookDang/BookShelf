import { describe, expect, it } from "vitest";

import { ROLE } from "@bookshelf/shared";

import { isOneOf } from "@/database/sql-check.js";

describe("isOneOf", () => {
  it("lists every value of the constant", () => {
    expect(isOneOf("role", ROLE)).toBe(`"role" IN ('ADMIN', 'LIBRARIAN', 'MEMBER')`);
  });

  it("escapes single quotes", () => {
    expect(isOneOf("note", { ODD: "it's" })).toBe(`"note" IN ('it''s')`);
  });
});
