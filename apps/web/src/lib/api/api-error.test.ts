import { describe, expect, expectTypeOf, it } from "vitest";

import { CLIENT_ERROR_CODE, ERROR_CODE, LOAN_ERROR_CODE } from "@bookshelf/shared";

import { ApiError, isApiErrorCode, isSessionExpired } from "./api-error";

function httpError(code: string, status = 422): ApiError {
  return new ApiError({ kind: "http", status, code, message: "Không mượn được" });
}

describe("isApiErrorCode", () => {
  it("accepts an ApiError whose code is in the list and narrows the code", () => {
    const error: unknown = httpError(LOAN_ERROR_CODE.LOAN_LIMIT_EXCEEDED);
    const codes = [LOAN_ERROR_CODE.LOAN_LIMIT_EXCEEDED, LOAN_ERROR_CODE.MEMBER_NOT_ACTIVE];

    expect(isApiErrorCode(error, codes)).toBe(true);
    if (isApiErrorCode(error, codes)) {
      expectTypeOf(error).toExtend<ApiError>();
      expectTypeOf(error.code).toEqualTypeOf<"LOAN_LIMIT_EXCEEDED" | "MEMBER_NOT_ACTIVE">();
    }
  });

  it("infers literal codes without `as const`", () => {
    const error: unknown = httpError(ERROR_CODE.VERSION_CONFLICT, 409);

    if (isApiErrorCode(error, ["VERSION_CONFLICT"])) {
      expectTypeOf(error.code).toEqualTypeOf<"VERSION_CONFLICT">();
    }
  });

  it("rejects an ApiError with another code", () => {
    expect(isApiErrorCode(httpError(ERROR_CODE.FORBIDDEN, 403), [ERROR_CODE.NOT_FOUND])).toBe(
      false,
    );
  });

  it("matches codes the web creates as well as codes from the API", () => {
    const cancelled = new ApiError({
      kind: "cancelled",
      code: CLIENT_ERROR_CODE.REQUEST_CANCELLED,
      message: "The request was cancelled",
    });

    expect(isApiErrorCode(cancelled, [CLIENT_ERROR_CODE.REQUEST_CANCELLED])).toBe(true);
  });

  it("rejects errors that are not ApiError, even with a matching code", () => {
    const plainError = Object.assign(new Error("x"), { code: ERROR_CODE.NOT_FOUND });
    const plainObject = { code: ERROR_CODE.NOT_FOUND };

    expect(isApiErrorCode(plainError, [ERROR_CODE.NOT_FOUND])).toBe(false);
    expect(isApiErrorCode(plainObject, [ERROR_CODE.NOT_FOUND])).toBe(false);
    expect(isApiErrorCode(null, [ERROR_CODE.NOT_FOUND])).toBe(false);
    expect(isApiErrorCode(undefined, [ERROR_CODE.NOT_FOUND])).toBe(false);
  });

  it("rejects every error when the list is empty", () => {
    expect(isApiErrorCode(httpError(ERROR_CODE.NOT_FOUND, 404), [])).toBe(false);
  });
});

describe("isSessionExpired", () => {
  function unauthenticated(path: string | null): ApiError {
    return new ApiError({
      kind: "http",
      status: 401,
      code: ERROR_CODE.UNAUTHENTICATED,
      message: "Vui lòng đăng nhập",
      path,
    });
  }

  it("is true for a 401 outside /api/auth/*", () => {
    expect(isSessionExpired(unauthenticated("/api/me"))).toBe(true);
    expect(isSessionExpired(unauthenticated("/api/loans/12"))).toBe(true);
  });

  it("treats a 401 with an unknown path as a lost session", () => {
    expect(isSessionExpired(unauthenticated(null))).toBe(true);
  });

  it("is false for a 401 from /api/auth/*: the screen shows it", () => {
    expect(isSessionExpired(unauthenticated("/api/auth/login"))).toBe(false);
    expect(isSessionExpired(unauthenticated("/api/auth/activate"))).toBe(false);
  });

  it("is false for other statuses and for errors that are not ApiError", () => {
    expect(isSessionExpired(httpError(ERROR_CODE.FORBIDDEN, 403))).toBe(false);
    expect(isSessionExpired(Object.assign(new Error("x"), { status: 401 }))).toBe(false);
  });
});
