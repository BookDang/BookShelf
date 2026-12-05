import { Controller, Get, type INestApplication } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { getRequestContext } from "@/common/logging/request-context.middleware.js";
import { configureApp } from "@/configure-app.js";

const REQUEST_ID = "0b8f6a2e-1d5c-4f7a-9a36-2a4d1f0c9e11";

@Controller("context")
class ContextController {
  @Get()
  read() {
    return { requestId: getRequestContext()?.requestId ?? null };
  }

  @Get("crash")
  crash(): never {
    throw new Error("boom");
  }
}

describe("request context and X-Request-Id (ADR-0003 section 2)", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ContextController],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it("gives each request an id, returned in X-Request-Id and readable by the handler", async () => {
    const res = await request(app.getHttpServer()).get("/api/context");
    const header = res.headers["x-request-id"];
    expect(header).toMatch(/^[0-9a-f-]{36}$/);
    expect(res.body).toEqual({ requestId: header });
  });

  it("keeps the id sent by the Next.js gateway", async () => {
    const res = await request(app.getHttpServer())
      .get("/api/context")
      .set("X-Request-Id", REQUEST_ID);
    expect(res.headers["x-request-id"]).toBe(REQUEST_ID);
    expect(res.body).toEqual({ requestId: REQUEST_ID });
  });

  it("replaces an id that is not a UUID", async () => {
    const res = await request(app.getHttpServer())
      .get("/api/context")
      .set("X-Request-Id", "<script>alert(1)</script>");
    expect(res.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("returns the id on error responses too", async () => {
    const res = await request(app.getHttpServer()).get("/api/context/crash");
    expect(res.status).toBe(500);
    expect(res.headers["x-request-id"]).toMatch(/^[0-9a-f-]{36}$/);
  });
});
