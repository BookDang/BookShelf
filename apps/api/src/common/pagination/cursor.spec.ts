import { describe, expect, it } from "vitest";

import { ApiError } from "@/common/errors/api-error.js";
import { decodeCursor, encodeCursor } from "@/common/pagination/cursor.js";

describe("cursor", () => {
  const scope = "GET /api/titles?q=dac nhan tam&sort=relevance";

  it("gives back the key of the last row", () => {
    const cursor = encodeCursor(scope, [0.82, 1534]);
    expect(decodeCursor(cursor, scope)).toEqual([0.82, 1534]);
  });

  it("is URL-safe", () => {
    expect(encodeCursor(scope, ["Đắc Nhân Tâm", 7])).toMatch(/^[A-Za-z0-9_-]+$/);
  });

  it("rejects a cursor reused with other filters", () => {
    const cursor = encodeCursor(scope, [0.82, 1534]);
    expect(() => decodeCursor(cursor, "GET /api/titles?q=other&sort=relevance")).toThrow(ApiError);
  });

  it("rejects a cursor that is not ours, with a field error on 'cursor'", () => {
    try {
      decodeCursor("not-a-cursor", scope);
      expect.unreachable();
    } catch (error) {
      expect(error).toBeInstanceOf(ApiError);
      expect((error as ApiError).getStatus()).toBe(400);
      expect((error as ApiError).fieldErrors).toEqual([
        expect.objectContaining({ field: "cursor", code: "INVALID_FORMAT" }),
      ]);
    }
  });
});
