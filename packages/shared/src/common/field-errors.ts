import type { z } from "zod";

import { FIELD_ERROR_CODE, type FieldErrorCode } from "./error.constants.js";
import type { FieldError } from "./problem.schema.js";

// Turns Zod issues into the `errors[]` of api-conventions.md sections 5 and 7,
// with Vietnamese messages. Used by the API validation pipe and by web forms,
// so both show the same message for the same mistake.
//
// Built-in checks get the messages below. A custom refinement must give its own
// Vietnamese message and may set `params: { fieldCode }` (default INVALID_FORMAT).
export function toFieldErrors(error: z.ZodError, input: unknown): FieldError[] {
  return error.issues.map((issue) => {
    const value = getValueAtPath(input, issue.path);
    const { code, message } = describeIssue(issue, value);
    return { field: issue.path.map(String).join("."), code, message };
  });
}

type Description = { code: FieldErrorCode; message: string };

function describeIssue(issue: z.core.$ZodIssue, value: unknown): Description {
  switch (issue.code) {
    case "invalid_type":
      return value === undefined || value === null
        ? required()
        : { code: FIELD_ERROR_CODE.INVALID_TYPE, message: "Giá trị không đúng kiểu dữ liệu" };
    case "too_small":
      return describeTooSmall(issue, value);
    case "too_big":
      return describeTooBig(issue);
    case "invalid_format":
      return { code: FIELD_ERROR_CODE.INVALID_FORMAT, message: formatMessage(issue.format) };
    case "invalid_value":
      return {
        code: FIELD_ERROR_CODE.INVALID_OPTION,
        message: "Giá trị không nằm trong danh sách cho phép",
      };
    case "custom":
      return { code: customFieldCode(issue.params), message: issue.message };
    default:
      return { code: FIELD_ERROR_CODE.INVALID_FORMAT, message: "Giá trị không hợp lệ" };
  }
}

function required(): Description {
  return { code: FIELD_ERROR_CODE.REQUIRED, message: "Vui lòng nhập thông tin này" };
}

function describeTooSmall(issue: z.core.$ZodIssueTooSmall, value: unknown): Description {
  const minimum = Number(issue.minimum);
  if (issue.origin === "string") {
    // An empty or blank text (trimmed before the check — GEN-02) means nothing was entered
    if (typeof value === "string" && value.trim() === "" && minimum >= 1) return required();
    return { code: FIELD_ERROR_CODE.TOO_SHORT, message: `Tối thiểu ${minimum} ký tự` };
  }
  if (issue.origin === "array" || issue.origin === "set") {
    return { code: FIELD_ERROR_CODE.TOO_SHORT, message: `Cần ít nhất ${minimum} mục` };
  }
  return {
    code: FIELD_ERROR_CODE.TOO_SMALL,
    message: issue.inclusive ? `Giá trị nhỏ nhất là ${minimum}` : `Giá trị phải lớn hơn ${minimum}`,
  };
}

function describeTooBig(issue: z.core.$ZodIssueTooBig): Description {
  const maximum = Number(issue.maximum);
  if (issue.origin === "string") {
    return { code: FIELD_ERROR_CODE.TOO_LONG, message: `Tối đa ${maximum} ký tự` };
  }
  if (issue.origin === "array" || issue.origin === "set") {
    return { code: FIELD_ERROR_CODE.TOO_LONG, message: `Tối đa ${maximum} mục` };
  }
  return {
    code: FIELD_ERROR_CODE.TOO_BIG,
    message: issue.inclusive ? `Giá trị lớn nhất là ${maximum}` : `Giá trị phải nhỏ hơn ${maximum}`,
  };
}

function formatMessage(format: string): string {
  switch (format) {
    case "email":
      return "Email không đúng định dạng";
    case "uuid":
      return "Mã không đúng định dạng";
    case "date":
      return "Ngày không đúng định dạng (YYYY-MM-DD)";
    case "datetime":
      return "Thời điểm không đúng định dạng";
    default:
      return "Giá trị không đúng định dạng";
  }
}

function customFieldCode(params: Record<string, unknown> | undefined): FieldErrorCode {
  const code = params?.fieldCode;
  const known = Object.values(FIELD_ERROR_CODE) as string[];
  return typeof code === "string" && known.includes(code)
    ? (code as FieldErrorCode)
    : FIELD_ERROR_CODE.INVALID_FORMAT;
}

function getValueAtPath(input: unknown, path: readonly PropertyKey[]): unknown {
  let current: unknown = input;
  for (const key of path) {
    if (current === null || typeof current !== "object") return undefined;
    current = (current as Record<PropertyKey, unknown>)[key];
  }
  return current;
}
