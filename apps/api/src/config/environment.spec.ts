import { describe, expect, it } from "vitest";
import { loadEnvironment } from "./environment.js";

const VALID_VARIABLES = {
  DB_HOST: "localhost",
  DB_PORT: "5432",
  DB_USER: "test-user",
  DB_PASSWORD: "test-password",
  DB_NAME: "test-db",
};

describe("loadEnvironment", () => {
  it("trả về cấu hình database khi đủ biến", () => {
    expect(loadEnvironment(VALID_VARIABLES)).toEqual({
      database: {
        host: "localhost",
        port: 5432,
        user: "test-user",
        password: "test-password",
        name: "test-db",
      },
    });
  });

  it("báo mọi biến còn thiếu trong một lần", () => {
    expect(() => loadEnvironment({})).toThrow(
      /DB_HOST: chưa đặt[^]*DB_PORT: chưa đặt[^]*DB_USER: chưa đặt[^]*DB_PASSWORD: chưa đặt[^]*DB_NAME: chưa đặt/,
    );
  });

  it("coi biến chỉ có khoảng trắng là chưa đặt", () => {
    expect(() => loadEnvironment({ ...VALID_VARIABLES, DB_HOST: "  " })).toThrow(
      "DB_HOST: chưa đặt",
    );
  });

  it.each(["1", "65535"])("nhận cổng %s", (port) => {
    expect(loadEnvironment({ ...VALID_VARIABLES, DB_PORT: port }).database.port).toBe(Number(port));
  });

  it.each(["0", "65536", "1.5", "abc"])("từ chối cổng %s", (port) => {
    expect(() => loadEnvironment({ ...VALID_VARIABLES, DB_PORT: port })).toThrow(
      "DB_PORT: phải là số nguyên từ 1 đến 65535",
    );
  });

  it("không để lộ mật khẩu trong thông báo lỗi", () => {
    expect(() => loadEnvironment({ ...VALID_VARIABLES, DB_PORT: "abc" })).toThrow(
      expect.objectContaining({ message: expect.not.stringContaining("test-password") as string }),
    );
  });
});
