import { describe, expect, it } from "vitest";

import { CLIENT_ERROR_CODE, ERROR_CODE, LOAN_ERROR_CODE } from "@bookshelf/shared";

import { ApiError } from "@/lib/api";

import { ERROR_MESSAGES, GENERIC_ERROR_MESSAGE } from "./error-messages";
import { presentError, toFieldErrorMap } from "./present-error";

const REQUEST_ID = "0b8f6a2e-1d5c-4f7a-9a36-2a4d1f0c9e11";

function problem(status: number, code: string, detail: string, path = "/api/loans"): ApiError {
  return new ApiError({ kind: "http", status, code, message: detail, path, requestId: REQUEST_ID });
}

function clientError(kind: "network" | "timeout" | "invalid_response" | "cancelled"): ApiError {
  const code = {
    network: CLIENT_ERROR_CODE.NETWORK_ERROR,
    timeout: CLIENT_ERROR_CODE.TIMEOUT,
    invalid_response: CLIENT_ERROR_CODE.UNEXPECTED_RESPONSE,
    cancelled: CLIENT_ERROR_CODE.REQUEST_CANCELLED,
  }[kind];
  return new ApiError({
    kind,
    code,
    message: "English text for logs",
    requestId: REQUEST_ID,
    cause: new Error("socket hang up"),
  });
}

describe("presentError", () => {
  it("shows nothing for a cancelled call", () => {
    expect(presentError(clientError("cancelled"))).toEqual({ kind: "silent" });
  });

  it.each([
    ["network", CLIENT_ERROR_CODE.NETWORK_ERROR],
    ["timeout", CLIENT_ERROR_CODE.TIMEOUT],
    ["invalid_response", CLIENT_ERROR_CODE.UNEXPECTED_RESPONSE],
  ] as const)("gives %s its own Vietnamese sentence and a retry", (kind, code) => {
    expect(presentError(clientError(kind))).toEqual({
      kind: "message",
      message: ERROR_MESSAGES[code],
      fieldErrors: {},
      action: "retry",
    });
  });

  it("never shows the English log text, the cause or the request id", () => {
    for (const kind of ["network", "timeout", "invalid_response"] as const) {
      const shown = JSON.stringify(presentError(clientError(kind)));
      expect(shown).not.toContain("English text for logs");
      expect(shown).not.toContain("socket hang up");
      expect(shown).not.toContain(REQUEST_ID);
    }
  });

  it("uses the API's Vietnamese detail when the web has no sentence of its own", () => {
    const error = problem(422, LOAN_ERROR_CODE.LOAN_LIMIT_EXCEEDED, "Độc giả đã mượn tối đa 5 bản");
    expect(presentError(error)).toEqual({
      kind: "message",
      message: "Độc giả đã mượn tối đa 5 bản",
      fieldErrors: {},
      action: "none",
    });
  });

  it("lets a screen give its own sentence for a code", () => {
    const error = problem(422, LOAN_ERROR_CODE.LOAN_LIMIT_EXCEEDED, "Độc giả đã mượn tối đa 5 bản");
    const messages = { [LOAN_ERROR_CODE.LOAN_LIMIT_EXCEEDED]: "Giỏ sách vượt giới hạn mượn" };
    expect(presentError(error, { messages })).toMatchObject({
      message: "Giỏ sách vượt giới hạn mượn",
    });
  });

  it("shows field errors next to their fields, with the API's summary", () => {
    const error = new ApiError({
      kind: "http",
      status: 400,
      code: ERROR_CODE.VALIDATION_FAILED,
      message: "Dữ liệu gửi lên không hợp lệ",
      fieldErrors: [
        { field: "email", code: "INVALID_FORMAT", message: "Email không đúng định dạng" },
        { field: "items.1.copyCode", code: "REQUIRED", message: "Vui lòng nhập mã bản sách" },
      ],
    });
    expect(presentError(error)).toEqual({
      kind: "message",
      message: "Dữ liệu gửi lên không hợp lệ",
      fieldErrors: {
        email: "Email không đúng định dạng",
        "items.1.copyCode": "Vui lòng nhập mã bản sách",
      },
      action: "none",
    });
  });

  it("asks to reload on VERSION_CONFLICT", () => {
    const error = problem(409, ERROR_CODE.VERSION_CONFLICT, "Dữ liệu đã thay đổi");
    expect(presentError(error)).toMatchObject({
      message: ERROR_MESSAGES[ERROR_CODE.VERSION_CONFLICT],
      action: "reload",
    });
  });

  it("asks to sign in when the session is lost", () => {
    const error = problem(401, ERROR_CODE.UNAUTHENTICATED, "Vui lòng đăng nhập", "/api/me");
    expect(presentError(error)).toMatchObject({ kind: "message", action: "sign_in" });
  });

  it("shows a wrong password on the sign-in screen without asking to sign in", () => {
    const error = problem(
      401,
      ERROR_CODE.INVALID_CREDENTIALS,
      "Email hoặc mật khẩu không đúng",
      "/api/auth/login",
    );
    expect(presentError(error)).toEqual({
      kind: "message",
      message: "Email hoặc mật khẩu không đúng",
      fieldErrors: {},
      action: "none",
    });
  });

  it("turns 403 and 404 into their own presentation", () => {
    expect(
      presentError(problem(403, ERROR_CODE.FORBIDDEN, "Bạn không có quyền thực hiện thao tác này")),
    ).toEqual({ kind: "forbidden", message: "Bạn không có quyền thực hiện thao tác này" });
    expect(presentError(problem(404, ERROR_CODE.NOT_FOUND, "Không tìm thấy độc giả"))).toEqual({
      kind: "not_found",
      message: "Không tìm thấy độc giả",
    });
  });

  it.each([
    [500, ERROR_CODE.INTERNAL_ERROR, "Đã xảy ra lỗi, vui lòng thử lại sau"],
    [502, ERROR_CODE.UPSTREAM_UNAVAILABLE, "Không kết nối được tới máy chủ. Vui lòng thử lại sau."],
    [504, ERROR_CODE.UPSTREAM_TIMEOUT, "Máy chủ phản hồi quá lâu. Vui lòng thử lại sau."],
  ])("offers a retry for %i", (status, code, detail) => {
    expect(presentError(problem(status, code, detail))).toEqual({
      kind: "message",
      message: detail,
      fieldErrors: {},
      action: "retry",
    });
  });

  it("uses its own sentence for an error page that is not problem+json, e.g. 502 from nginx", () => {
    const error = new ApiError({
      kind: "http",
      status: 502,
      code: CLIENT_ERROR_CODE.UNEXPECTED_RESPONSE,
      message: "Unexpected response from the API",
    });
    expect(presentError(error)).toMatchObject({
      message: ERROR_MESSAGES[CLIENT_ERROR_CODE.UNEXPECTED_RESPONSE],
      action: "retry",
    });
  });

  it("shows a generic sentence for an error that is not ApiError", () => {
    expect(presentError(new TypeError("x is undefined"))).toEqual({
      kind: "message",
      message: GENERIC_ERROR_MESSAGE,
      fieldErrors: {},
      action: "retry",
    });
  });

  it("has a sentence for every code only the web creates, except a cancel", () => {
    for (const code of Object.values(CLIENT_ERROR_CODE)) {
      if (code === CLIENT_ERROR_CODE.REQUEST_CANCELLED) continue;
      expect(ERROR_MESSAGES[code]).toBeTruthy();
    }
  });
});

describe("toFieldErrorMap", () => {
  it("keeps the first sentence of each field", () => {
    expect(
      toFieldErrorMap([
        { field: "email", code: "REQUIRED", message: "Vui lòng nhập email" },
        { field: "email", code: "INVALID_FORMAT", message: "Email không đúng định dạng" },
      ]),
    ).toEqual({ email: "Vui lòng nhập email" });
  });
});
