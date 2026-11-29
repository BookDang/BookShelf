import { STATUS_CODES } from "node:http";

import {
  type ArgumentsHost,
  Catch,
  type ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from "@nestjs/common";
import type { Response } from "express";
import { QueryFailedError } from "typeorm";

import {
  ERROR_CODE,
  FIELD_ERROR_CODE,
  type FieldError,
  PROBLEM_CONTENT_TYPE,
  type ProblemDetails,
} from "@bookshelf/shared";

import { ApiError } from "@/common/errors/api-error.js";

const INTERNAL_ERROR_DETAIL = "Đã xảy ra lỗi, vui lòng thử lại sau";

// Framework errors that carry no code of ours (unknown route, bad JSON body…)
const HTTP_STATUS_ERRORS: Record<number, { code: string; detail: string }> = {
  400: { code: ERROR_CODE.VALIDATION_FAILED, detail: "Dữ liệu gửi lên không hợp lệ" },
  401: { code: ERROR_CODE.UNAUTHENTICATED, detail: "Vui lòng đăng nhập để tiếp tục" },
  403: { code: ERROR_CODE.FORBIDDEN, detail: "Bạn không có quyền thực hiện thao tác này" },
  404: { code: ERROR_CODE.NOT_FOUND, detail: "Không tìm thấy dữ liệu yêu cầu" },
  413: { code: ERROR_CODE.PAYLOAD_TOO_LARGE, detail: "Dữ liệu gửi lên quá lớn" },
};

// PostgreSQL error codes (overview 5.4)
const UNIQUE_VIOLATION = "23505";
const CONCURRENCY_FAILURES = new Set(["40P01", "40001"]); // deadlock, serialization

// Turns every error into the error body of docs/architecture/api-conventions.md
// section 5, so the web can rely on one format. Technical details stay in the
// log and never reach the user (NFR-07-03).
@Catch()
export class ProblemDetailsFilter implements ExceptionFilter {
  private readonly logger = new Logger(ProblemDetailsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const problem = this.toProblem(exception);
    if (problem.status >= 500) {
      this.logger.error(
        exception instanceof Error ? (exception.stack ?? exception.message) : exception,
      );
    }
    host
      .switchToHttp()
      .getResponse<Response>()
      .status(problem.status)
      .type(PROBLEM_CONTENT_TYPE)
      .json(problem);
  }

  private toProblem(exception: unknown): ProblemDetails {
    if (exception instanceof ApiError) {
      return createProblem(
        exception.getStatus(),
        exception.code,
        exception.detail,
        exception.fieldErrors,
      );
    }
    if (exception instanceof HttpException) {
      return fromHttpException(exception.getStatus());
    }
    if (exception instanceof QueryFailedError) {
      return fromDatabaseError(exception.driverError as unknown) ?? internalError();
    }
    return internalError();
  }
}

function createProblem(
  status: number,
  code: string,
  detail: string,
  errors?: FieldError[],
): ProblemDetails {
  return {
    type: "about:blank",
    title: STATUS_CODES[status] ?? "Error",
    status,
    detail,
    code,
    ...(errors && errors.length > 0 ? { errors } : {}),
  };
}

function internalError(): ProblemDetails {
  return createProblem(
    HttpStatus.INTERNAL_SERVER_ERROR,
    ERROR_CODE.INTERNAL_ERROR,
    INTERNAL_ERROR_DETAIL,
  );
}

function fromHttpException(status: number): ProblemDetails {
  if (status >= 500) return internalError();
  const known = HTTP_STATUS_ERRORS[status];
  return known
    ? createProblem(status, known.code, known.detail)
    : createProblem(status, ERROR_CODE.REQUEST_REJECTED, "Yêu cầu không được chấp nhận");
}

// A service should map database errors to business errors itself; this is the
// safety net. Values from the database message are never echoed back.
function fromDatabaseError(rawDriverError: unknown): ProblemDetails | undefined {
  const driverError = rawDriverError as { code?: string; detail?: string } | undefined;
  if (driverError?.code === UNIQUE_VIOLATION) {
    return createProblem(
      HttpStatus.CONFLICT,
      ERROR_CODE.DUPLICATE_VALUE,
      "Giá trị đã được sử dụng",
      duplicateFieldErrors(driverError.detail),
    );
  }
  if (driverError?.code && CONCURRENCY_FAILURES.has(driverError.code)) {
    return createProblem(
      HttpStatus.CONFLICT,
      ERROR_CODE.CONCURRENT_UPDATE,
      "Có thao tác khác đang xử lý cùng dữ liệu. Vui lòng thử lại.",
    );
  }
  return undefined;
}

// "Key (email)=(a@b.c) already exists." -> the email field, without the value
function duplicateFieldErrors(detail: string | undefined): FieldError[] {
  const columns = /^Key \(([^)]+)\)=/.exec(detail ?? "")?.[1];
  if (!columns) return [];
  return columns.split(",").map((column) => ({
    field: column.trim().replace(/_([a-z0-9])/g, (_, letter: string) => letter.toUpperCase()),
    code: FIELD_ERROR_CODE.ALREADY_EXISTS,
    message: "Giá trị này đã được sử dụng",
  }));
}
