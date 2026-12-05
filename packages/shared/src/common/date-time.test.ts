import { describe, expect, it } from "vitest";

import { formatDate, formatDateTime } from "./date-time.js";

describe("formatDateTime", () => {
  it("shows an instant in UTC+7 as dd/MM/yyyy HH:mm (GEN-08)", () => {
    expect(formatDateTime("2026-12-05T03:04:00.000Z")).toBe("05/12/2026 10:04");
  });

  it("moves to the next day when UTC+7 is past midnight", () => {
    expect(formatDateTime("2026-12-13T16:59:59.000Z")).toBe("13/12/2026 23:59");
    expect(formatDateTime("2026-12-13T17:00:00.000Z")).toBe("14/12/2026 00:00");
  });

  it("uses a 24-hour clock", () => {
    expect(formatDateTime(new Date("2026-01-01T12:30:00.000Z"))).toBe("01/01/2026 19:30");
  });

  it("refuses a value that is not a date", () => {
    expect(() => formatDateTime("not a date")).toThrow(RangeError);
  });
});

describe("formatDate", () => {
  it("shows a calendar date as dd/MM/yyyy without moving it", () => {
    expect(formatDate("2001-05-20")).toBe("20/05/2001");
    expect(formatDate("2026-12-31")).toBe("31/12/2026");
  });

  it("refuses anything but YYYY-MM-DD", () => {
    expect(() => formatDate("20/05/2001")).toThrow(RangeError);
    expect(() => formatDate("2001-05-20T00:00:00Z")).toThrow(RangeError);
  });
});
