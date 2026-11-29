import { type ArgumentMetadata, HttpStatus, Injectable, type PipeTransform } from "@nestjs/common";

import { ERROR_CODE, toFieldErrors } from "@bookshelf/shared";

import { ApiError } from "@/common/errors/api-error.js";
import { getSchema } from "@/common/validation/create-schema-class.js";

// Global pipe: checks every body, query and typed path parameter against the
// Zod schema of its class (GEN-01 → GEN-03, api-conventions.md section 7)
@Injectable()
export class ZodValidationPipe implements PipeTransform {
  transform(value: unknown, metadata: ArgumentMetadata): unknown {
    const schema = getSchema(metadata.metatype);
    if (!schema) {
      // Every body, query and path parameter must be checked; failing loudly catches a
      // handler that forgot its schema during development and in tests
      if (metadata.type === "body" || metadata.type === "query" || metadata.type === "param") {
        const decorator = { body: "Body", query: "Query", param: "Param" }[metadata.type];
        throw new Error(
          `Type the @${decorator}() parameter with a class from createSchemaClass() so it is validated (GEN-01)`,
        );
      }
      return value;
    }

    const result = schema.safeParse(value);
    if (!result.success) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        ERROR_CODE.VALIDATION_FAILED,
        "Dữ liệu không hợp lệ",
        toFieldErrors(result.error, value),
      );
    }
    return result.data;
  }
}
