import { expect, test } from "@playwright/test";

import { HEALTH_STATUS } from "@bookshelf/shared";

// The path every screen uses for data: the Next.js gateway, then NestJS, then
// PostgreSQL through the app account (ADR-0004)
test("the API and PostgreSQL answer through the web gateway", async ({ request }) => {
  const response = await request.get("/api/health");

  expect(response.status()).toBe(200);
  expect(response.headers()["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  expect(await response.json()).toEqual({
    status: HEALTH_STATUS.OK,
    database: HEALTH_STATUS.OK,
  });
});
