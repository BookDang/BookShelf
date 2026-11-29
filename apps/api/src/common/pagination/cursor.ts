import { createHash } from "node:crypto";

import { HttpStatus } from "@nestjs/common";
import { z } from "zod";

import { ERROR_CODE, FIELD_ERROR_CODE } from "@bookshelf/shared";

import { ApiError } from "@/common/errors/api-error.js";

// Cursor (keyset) pagination, api-conventions.md section 3.1. A cursor holds the
// sort key and id of the last row returned, plus a fingerprint of the endpoint
// and filters it belongs to, so it cannot be reused with other filters.
//
//   scope: what the list depends on, e.g. "GET /api/titles?q=dac nhan tam&sort=relevance"
//   key:   the sort values of the last row, ending with its id, e.g. [0.82, 1534]

export type CursorKey = Array<string | number | null>;

const cursorSchema = z.object({
  scope: z.string(),
  key: z.array(z.union([z.string(), z.number(), z.null()])).min(1),
});

export function encodeCursor(scope: string, key: CursorKey): string {
  return Buffer.from(JSON.stringify({ scope: fingerprint(scope), key })).toString("base64url");
}

export function decodeCursor(cursor: string, scope: string): CursorKey {
  try {
    const parsed = cursorSchema.parse(
      JSON.parse(Buffer.from(cursor, "base64url").toString("utf8")),
    );
    if (parsed.scope === fingerprint(scope)) return parsed.key;
  } catch {
    // Not a cursor of ours: reported below like a stale one
  }
  throw new ApiError(HttpStatus.BAD_REQUEST, ERROR_CODE.VALIDATION_FAILED, "Dữ liệu không hợp lệ", [
    {
      field: "cursor",
      code: FIELD_ERROR_CODE.INVALID_FORMAT,
      message: "Con trỏ phân trang không hợp lệ. Vui lòng tải lại danh sách.",
    },
  ]);
}

function fingerprint(scope: string): string {
  return createHash("sha256").update(scope).digest("base64url").slice(0, 16);
}
