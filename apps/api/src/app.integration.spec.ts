import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import { afterAll, beforeAll, expect, it } from "vitest";

import { ERROR_CODE, HEALTH_STATUS, PROBLEM_CONTENT_TYPE } from "@bookshelf/shared";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/configure-app.js";
import { describeWithDatabase } from "@/testing/integration.js";

// Integration level (docs/testing/test-plan.md section 3.2): the whole app
// module, set up as main.ts does, on the migrated PostgreSQL through the app
// account, called over HTTP
describeWithDatabase("API on PostgreSQL", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("reports itself and PostgreSQL as healthy", async () => {
    await request(app.getHttpServer())
      .get("/api/health")
      .expect(200, { status: HEALTH_STATUS.OK, database: HEALTH_STATUS.OK });
  });

  it("answers an unknown path with a problem in Vietnamese and a request id", async () => {
    const response = await request(app.getHttpServer()).get("/api/khong-co").expect(404);

    expect(response.headers["content-type"]).toContain(PROBLEM_CONTENT_TYPE);
    expect(response.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
    expect(response.body).toMatchObject({ status: 404, code: ERROR_CODE.NOT_FOUND });
  });
});
