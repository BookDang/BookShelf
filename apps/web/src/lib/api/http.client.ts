import { createHttpClient } from "./http-core";

// For hooks of each feature (ADR-0003 section 3). Relative /api/... paths go
// to the Next.js gateway, which forwards them to NestJS (ADR-0004); the browser
// sends the session cookie itself. A 401 is thrown like any other ApiError:
// TanStack Query clears the cache and redirects (api-conventions.md section 11.4).
export const browserHttp = createHttpClient({ baseUrl: "" });
