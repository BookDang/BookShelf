import { describe, expect, it } from "vitest";
import { z } from "zod";

import {
  createCursorResultSchema,
  createPageResultSchema,
  cursorQuerySchema,
  pageQuerySchema,
} from "./pagination.schema.js";

describe("pageQuerySchema", () => {
  it("defaults to the first page of 20 rows (GEN-07)", () => {
    expect(pageQuerySchema.parse({})).toEqual({ page: 1, pageSize: 20 });
  });

  it("reads numbers from query strings", () => {
    expect(pageQuerySchema.parse({ page: "3", pageSize: "50" })).toEqual({ page: 3, pageSize: 50 });
  });

  it("rejects more than 100 rows instead of capping", () => {
    expect(pageQuerySchema.safeParse({ pageSize: "101" }).success).toBe(false);
  });

  it("rejects page 0 and fractions", () => {
    expect(pageQuerySchema.safeParse({ page: "0" }).success).toBe(false);
    expect(pageQuerySchema.safeParse({ page: "1.5" }).success).toBe(false);
  });
});

describe("cursorQuerySchema", () => {
  it("starts without a cursor and defaults to 20 rows", () => {
    expect(cursorQuerySchema.parse({})).toEqual({ limit: 20 });
  });

  it("rejects an empty cursor and more than 100 rows", () => {
    expect(cursorQuerySchema.safeParse({ cursor: "" }).success).toBe(false);
    expect(cursorQuerySchema.safeParse({ limit: "101" }).success).toBe(false);
  });
});

describe("result schemas", () => {
  const item = z.object({ id: z.int() });

  it("accepts a page result", () => {
    const result = { items: [{ id: 1 }], page: 1, pageSize: 20, totalItems: 1 };
    expect(createPageResultSchema(item).parse(result)).toEqual(result);
  });

  it("accepts a cursor result, with null at the end", () => {
    const result = { items: [{ id: 1 }], nextCursor: null };
    expect(createCursorResultSchema(item).parse(result)).toEqual(result);
  });

  it("rejects a body that is not the expected list (an HTML error page, an error object)", () => {
    expect(createCursorResultSchema(item).safeParse("<html>502</html>").success).toBe(false);
    expect(createPageResultSchema(item).safeParse({ success: false }).success).toBe(false);
  });
});
