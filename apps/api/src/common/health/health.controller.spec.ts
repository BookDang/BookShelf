import type { INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import { DataSource } from "typeorm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HEALTH_STATUS } from "@bookshelf/shared";

import { HEALTH_CHECK_TIMEOUT_MS, HealthController } from "@/common/health/health.controller.js";
import { configureApp } from "@/configure-app.js";

// Goes through HTTP with the real app setup, so it also covers the /api prefix.
// The real PostgreSQL connection is checked by the CI smoke test.
describe("GET /api/health", () => {
  const query = vi.fn();
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: DataSource, useValue: { query } }],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApp(app);
    await app.init();
  });

  afterEach(async () => {
    vi.useRealTimers();
    await app.close();
    query.mockReset();
  });

  it("responds 200 when PostgreSQL answers", async () => {
    query.mockResolvedValue([{ "?column?": 1 }]);

    await request(app.getHttpServer())
      .get("/api/health")
      .expect(200, { status: HEALTH_STATUS.OK, database: HEALTH_STATUS.OK });
  });

  it("responds 503 when PostgreSQL is unreachable", async () => {
    query.mockRejectedValue(new Error("connect ECONNREFUSED"));

    await request(app.getHttpServer())
      .get("/api/health")
      .expect(503, { status: HEALTH_STATUS.ERROR, database: HEALTH_STATUS.ERROR });
  });

  it("responds 503 when PostgreSQL does not answer in time", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const queryStarted = new Promise<void>((resolve) => {
      query.mockImplementation(() => {
        resolve();
        return new Promise(() => {}); // a hung database never answers
      });
    });

    const response = request(app.getHttpServer())
      .get("/api/health")
      .then((res) => res);
    await queryStarted;
    await vi.advanceTimersByTimeAsync(HEALTH_CHECK_TIMEOUT_MS);

    const res = await response;
    expect(res.status).toBe(503);
    expect(res.body).toEqual({ status: HEALTH_STATUS.ERROR, database: HEALTH_STATUS.ERROR });
  });
});
