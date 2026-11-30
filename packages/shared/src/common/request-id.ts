// X-Request-Id ties together the log lines of one request in Next.js and
// NestJS (NFR-09-01, ADR-0003 section 2)
export const REQUEST_ID_HEADER = "X-Request-Id";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Only a UUID sent from outside is kept, so a client cannot write arbitrary
// text into the logs (ADR-0004 section 2)
export function isRequestId(value: string): boolean {
  return UUID_PATTERN.test(value);
}
