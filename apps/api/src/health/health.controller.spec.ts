import type { AddressInfo } from "node:net";
import { type INestApplication, Logger } from "@nestjs/common";
import { Test } from "@nestjs/testing";
import { DataSource } from "typeorm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HealthController } from "./health.controller.js";

describe("HealthController", () => {
  // Thay cho database thật
  const query = vi.fn();
  let app: INestApplication;
  let baseUrl: string;

  beforeEach(async () => {
    query.mockReset();
    const module = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: DataSource, useValue: { query } }],
    }).compile();

    app = module.createNestApplication({ logger: false });
    // Cổng 0: hệ điều hành tự chọn cổng trống
    await app.listen(0, "127.0.0.1");
    const { port } = (app.getHttpServer() as { address(): AddressInfo }).address();
    baseUrl = `http://127.0.0.1:${port}`;
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    await app.close();
  });

  it("live trả về 200 mà không gọi database", async () => {
    const response = await fetch(`${baseUrl}/health/live`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok" });
    expect(query).not.toHaveBeenCalled();
  });

  it("ready trả về 200 khi database phản hồi", async () => {
    query.mockResolvedValue([]);

    const response = await fetch(`${baseUrl}/health/ready`);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", database: "up" });
  });

  it("ready trả về 503 khi database lỗi, chi tiết lỗi chỉ nằm trong log", async () => {
    const logError = vi.spyOn(Logger.prototype, "error");
    query.mockRejectedValue(new Error("chi tiết nội bộ"));

    const response = await fetch(`${baseUrl}/health/ready`);

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ status: "error", database: "down" });
    expect(logError).toHaveBeenCalledWith(expect.stringContaining("chi tiết nội bộ"));
  });

  // Chờ thật 2 giây để chắc chắn trả lời trước khi Docker hết hạn sau 5 giây
  it("ready trả về 503 khi database không phản hồi", { timeout: 5000 }, async () => {
    query.mockReturnValue(new Promise(() => {}));

    const response = await fetch(`${baseUrl}/health/ready`);

    expect(response.status).toBe(503);
  });
});
