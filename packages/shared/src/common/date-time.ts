// Time zone of the library (BP-12): every time is shown in UTC+7 (GEN-08)
export const LIBRARY_TIME_ZONE = "Asia/Ho_Chi_Minh";

const DATE_TIME_PARTS = new Intl.DateTimeFormat("en-GB", {
  timeZone: LIBRARY_TIME_ZONE,
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

// An instant sent by the API as ISO 8601 in UTC, e.g. "2026-12-13T16:59:59.000Z",
// shown as "dd/MM/yyyy HH:mm" in the library's time zone (api-conventions.md 10)
export function formatDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) {
    throw new RangeError(`Not a valid date-time: ${String(value)}`);
  }
  const parts = Object.fromEntries(
    DATE_TIME_PARTS.formatToParts(date).map(({ type, value: part }) => [type, part]),
  );
  return `${parts.day}/${parts.month}/${parts.year} ${parts.hour}:${parts.minute}`;
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

// A calendar date sent as "YYYY-MM-DD", e.g. a birth date, shown as
// "dd/MM/yyyy". It has no time, so it is never moved between time zones.
export function formatDate(value: string): string {
  const match = DATE_ONLY.exec(value);
  if (!match) throw new RangeError(`Not a YYYY-MM-DD date: ${value}`);
  const [, year, month, day] = match;
  return `${day}/${month}/${year}`;
}
