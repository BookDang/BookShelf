import { describe, expect, expectTypeOf, it, vi } from "vitest";

import { ERROR_CODE, LOAN_ERROR_CODE, loanEligibilityResponseSchema } from "@bookshelf/shared";

import { ApiError, type HttpClient, type HttpRequest, isApiErrorCode } from "@/lib/api";
import { createHttpClient } from "@/lib/api/http-core";

import { CHECK_LOAN_ELIGIBILITY_ERROR_CODES, createLoansApi } from "./loans.api";

const NOT_ELIGIBLE = {
  eligible: false,
  reasons: [
    {
      code: LOAN_ERROR_CODE.MEMBER_HAS_OVERDUE_ITEMS,
      message: "Độc giả đang có 2 lượt mượn quá hạn",
    },
  ],
  remainingLoans: 3,
};

// A fake HttpClient: the SDK test checks what the SDK asks for, not HTTP.
// vi.fn cannot mock a generic method, so the mock sits behind a wrapper.
function fakeHttp(result: unknown) {
  const request = vi.fn<(request: HttpRequest<unknown>) => Promise<unknown>>(() =>
    result instanceof Error ? Promise.reject(result) : Promise.resolve(result),
  );
  const http: HttpClient = {
    request: <T>(httpRequest: HttpRequest<T>) => request(httpRequest) as Promise<T>,
  };
  return { http, request };
}

describe("createLoansApi", () => {
  describe("checkLoanEligibility", () => {
    it("asks for the member's eligibility with the endpoint schema and the signal", async () => {
      const { http, request } = fakeHttp(NOT_ELIGIBLE);
      const signal = new AbortController().signal;

      const result = await createLoansApi(http).checkLoanEligibility(12, { signal });

      expect(result).toEqual(NOT_ELIGIBLE);
      expect(request).toHaveBeenCalledWith({
        path: "/api/members/12/loan-eligibility",
        schema: loanEligibilityResponseSchema,
        signal,
      });
    });

    it("lets the ApiError through unchanged", async () => {
      const error = new ApiError({
        kind: "http",
        status: 404,
        code: ERROR_CODE.NOT_FOUND,
        message: "Không tìm thấy độc giả",
        requestId: "req-1",
      });
      const { http } = fakeHttp(error);

      await expect(createLoansApi(http).checkLoanEligibility(12)).rejects.toBe(error);
    });

    it("lets a caller narrow the codes it declares", async () => {
      const { http } = fakeHttp(
        new ApiError({ kind: "http", status: 404, code: ERROR_CODE.NOT_FOUND, message: "x" }),
      );

      const error: unknown = await createLoansApi(http)
        .checkLoanEligibility(12)
        .catch((caught: unknown) => caught);

      expect(isApiErrorCode(error, CHECK_LOAN_ELIGIBILITY_ERROR_CODES)).toBe(true);
      if (isApiErrorCode(error, CHECK_LOAN_ELIGIBILITY_ERROR_CODES)) {
        expectTypeOf(error.code).toEqualTypeOf<"NOT_FOUND">();
      }
    });

    it("fails as invalid_response when a reason code is not a loan business code", async () => {
      const body = { ...NOT_ELIGIBLE, reasons: [{ code: "SOMETHING_NEW", message: "x" }] };
      const http = createHttpClient({
        baseUrl: "http://api",
        fetch: () =>
          Promise.resolve(
            new Response(JSON.stringify(body), {
              status: 200,
              headers: { "content-type": "application/json" },
            }),
          ),
      });

      await expect(createLoansApi(http).checkLoanEligibility(12)).rejects.toMatchObject({
        kind: "invalid_response",
        code: "UNEXPECTED_RESPONSE",
      });
    });
  });
});
