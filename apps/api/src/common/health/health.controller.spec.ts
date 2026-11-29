import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import { afterAll, beforeAll, describe, it } from "vitest";

import { HEALTH_STATUS } from "@bookshelf/shared";

import { AppModule } from "@/app.module.js";
import { configureApp } from "@/configure-app.js";

// Goes through HTTP with the real app setup, so it also covers the /api prefix
describe("GET /api/health", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("responds 200 with status OK", async () => {
    await request(app.getHttpServer()).get("/api/health").expect(200, { status: HEALTH_STATUS.OK });
  });
});
