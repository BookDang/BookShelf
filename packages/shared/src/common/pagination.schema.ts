import { z } from "zod";

import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "./pagination.constants.js";

// Two pagination styles; each list endpoint uses exactly one
// (api-conventions.md section 3.1). Query values arrive as strings, hence coerce.

// Page numbers: tables with page buttons and a total count
export const pageQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

export function createPageResultSchema<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    page: z.int().min(1),
    pageSize: z.int().min(1).max(MAX_PAGE_SIZE),
    totalItems: z.int().min(0),
  });
}
export type PageResult<T> = { items: T[]; page: number; pageSize: number; totalItems: number };

// Cursor (keyset): infinite scroll, no duplicates or gaps when data changes.
// The cursor is opaque to the web: it only stores and sends back `nextCursor`.
export const cursorQuerySchema = z.object({
  cursor: z.string().min(1).max(500).optional(),
  limit: z.coerce.number().int().min(1).max(MAX_PAGE_SIZE).default(DEFAULT_PAGE_SIZE),
});
export type CursorQuery = z.infer<typeof cursorQuerySchema>;

export function createCursorResultSchema<T extends z.ZodType>(item: T) {
  return z.object({
    items: z.array(item),
    // null when there is nothing more to load
    nextCursor: z.string().nullable(),
  });
}
export type CursorResult<T> = { items: T[]; nextCursor: string | null };
