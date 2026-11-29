import { Body, Controller, Get, type INestApplication, Param, Post, Query } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import request from "supertest";
import type { App } from "supertest/types.js";
import { QueryFailedError } from "typeorm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { z } from "zod";

import { pageQuerySchema, problemDetailsSchema } from "@bookshelf/shared";

import { ApiError } from "@/common/errors/api-error.js";
import { createSchemaClass } from "@/common/validation/create-schema-class.js";
import { configureApp } from "@/configure-app.js";

// Sample endpoints (the "endpoint mẫu" of #15), only for this test: they run
// through the real app setup so every error comes out of the global pipe and
// filter in the format of docs/architecture/api-conventions.md section 5.
const sampleBodySchema = z.object({
  fullName: z.string().trim().min(1).max(100),
  email: z.email(),
});
class SampleBody extends createSchemaClass(sampleBodySchema) {}
class SampleQuery extends createSchemaClass(pageQuerySchema) {}
class SampleParams extends createSchemaClass(z.object({ id: z.uuid() })) {}

@Controller("samples")
class SampleController {
  @Post()
  create(@Body() body: SampleBody): SampleBody {
    return body;
  }

  @Get()
  list(@Query() query: SampleQuery) {
    return { items: [], ...query, totalItems: 0 };
  }

  @Post("unchecked")
  unchecked(@Body() body: Record<string, unknown>) {
    return body;
  }

  @Get("with-schema/:id")
  find(@Param() params: SampleParams): SampleParams {
    return params;
  }

  @Get("without-schema/:id")
  findUnchecked(@Param("id") id: string) {
    return { id };
  }

  @Get("rule")
  rule(): never {
    throw new ApiError(422, "LOAN_LIMIT_EXCEEDED", "Độc giả đã mượn đủ 5 bản");
  }

  @Get("duplicate")
  duplicate(): never {
    const driverError = Object.assign(new Error("Unique constraint violation"), {
      code: "23505",
      detail: "Key (member_code)=(M000001) already exists.",
    });
    throw new QueryFailedError("INSERT ...", [], driverError);
  }

  @Get("deadlock")
  deadlock(): never {
    const driverError = Object.assign(new Error("Deadlock detected"), { code: "40P01" });
    throw new QueryFailedError("UPDATE ...", [], driverError);
  }

  @Get("crash")
  crash(): never {
    throw new Error("connection string postgres://secret@db");
  }
}

describe("error format through the global pipe and filter", () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [SampleController],
    }).compile();
    // The 500 cases log on purpose; keep the test output quiet
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  function expectProblem(res: request.Response, status: number, code: string): void {
    expect(res.status).toBe(status);
    expect(res.headers["content-type"]).toMatch(/^application\/problem\+json/);
    expect(problemDetailsSchema.parse(res.body)).toMatchObject({
      type: "about:blank",
      status,
      code,
    });
  }

  it("returns field errors in Vietnamese for an invalid body (400)", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/samples")
      .send({ fullName: "  ", email: "bad" });
    expectProblem(res, 400, "VALIDATION_FAILED");
    expect(res.body).toMatchObject({
      title: "Bad Request",
      detail: "Dữ liệu không hợp lệ",
      errors: [
        { field: "fullName", code: "REQUIRED", message: "Vui lòng nhập thông tin này" },
        { field: "email", code: "INVALID_FORMAT", message: "Email không đúng định dạng" },
      ],
    });
  });

  it("passes the parsed body: trimmed, unknown fields removed (GEN-02)", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/samples")
      .send({ fullName: "  Nguyễn An  ", email: "an@example.com", role: "ADMIN" });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ fullName: "Nguyễn An", email: "an@example.com" });
  });

  it("checks query parameters: defaults, and more than 100 rows rejected", async () => {
    const ok = await request(app.getHttpServer()).get("/api/samples?page=2");
    expect(ok.body).toEqual({ items: [], page: 2, pageSize: 20, totalItems: 0 });

    const tooMany = await request(app.getHttpServer()).get("/api/samples?pageSize=101");
    expectProblem(tooMany, 400, "VALIDATION_FAILED");
    expect(tooMany.body).toMatchObject({ errors: [{ field: "pageSize", code: "TOO_BIG" }] });
  });

  it("refuses a body that was not declared with a schema (GEN-01)", async () => {
    const res = await request(app.getHttpServer()).post("/api/samples/unchecked").send({ a: 1 });
    expectProblem(res, 500, "INTERNAL_ERROR");
  });

  it("validates path parameters and refuses params without a schema", async () => {
    const id = "200c109b-5c2d-4555-89ee-27b5350b7abf";
    const valid = await request(app.getHttpServer()).get(`/api/samples/with-schema/${id}`);
    expect(valid.status).toBe(200);
    expect(valid.body).toEqual({ id });

    const invalid = await request(app.getHttpServer()).get("/api/samples/with-schema/invalid");
    expectProblem(invalid, 400, "VALIDATION_FAILED");
    expect(invalid.body).toMatchObject({ errors: [{ field: "id", code: "INVALID_FORMAT" }] });

    const unchecked = await request(app.getHttpServer()).get(`/api/samples/without-schema/${id}`);
    expectProblem(unchecked, 500, "INTERNAL_ERROR");
  });

  it("returns a business rule error as 422 with its own code", async () => {
    const res = await request(app.getHttpServer()).get("/api/samples/rule");
    expectProblem(res, 422, "LOAN_LIMIT_EXCEEDED");
    expect(res.body).toMatchObject({ detail: "Độc giả đã mượn đủ 5 bản" });
  });

  it("maps a unique violation to 409 with the field, without echoing the value", async () => {
    const res = await request(app.getHttpServer()).get("/api/samples/duplicate");
    expectProblem(res, 409, "DUPLICATE_VALUE");
    expect(res.body).toMatchObject({ errors: [{ field: "memberCode", code: "ALREADY_EXISTS" }] });
    expect(JSON.stringify(res.body)).not.toContain("M000001");
  });

  it("maps a deadlock to 409 CONCURRENT_UPDATE", async () => {
    const res = await request(app.getHttpServer()).get("/api/samples/deadlock");
    expectProblem(res, 409, "CONCURRENT_UPDATE");
  });

  it("hides the details of an unexpected error (500, NFR-07-03)", async () => {
    const res = await request(app.getHttpServer()).get("/api/samples/crash");
    expectProblem(res, 500, "INTERNAL_ERROR");
    expect(res.body).toMatchObject({ detail: "Đã xảy ra lỗi, vui lòng thử lại sau" });
    expect(JSON.stringify(res.body)).not.toContain("secret");
  });

  it("answers an unknown route with 404 NOT_FOUND", async () => {
    const res = await request(app.getHttpServer()).get("/api/does-not-exist");
    expectProblem(res, 404, "NOT_FOUND");
  });

  it("answers a malformed JSON body with 400", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/samples")
      .set("Content-Type", "application/json")
      .send("{ not json");
    expectProblem(res, 400, "VALIDATION_FAILED");
  });

  it("answers a body over the size limit with 413", async () => {
    const res = await request(app.getHttpServer())
      .post("/api/samples")
      .send({ fullName: "x".repeat(200_000), email: "an@example.com" });
    expectProblem(res, 413, "PAYLOAD_TOO_LARGE");
  });

  it("never answers an error with status 200", async () => {
    const paths = ["/api/samples/rule", "/api/samples/crash", "/api/does-not-exist"];
    for (const path of paths) {
      const res = await request(app.getHttpServer()).get(path);
      expect(res.status).toBeGreaterThanOrEqual(400);
    }
  });
});
