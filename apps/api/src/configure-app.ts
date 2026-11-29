import type { INestApplication } from "@nestjs/common";

import { ProblemDetailsFilter } from "@/common/errors/problem-details.filter.js";
import { ZodValidationPipe } from "@/common/validation/zod-validation.pipe.js";

// Shared by main.ts and the tests so both run the app with the same settings
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix("api");
  // docs/architecture/api-conventions.md sections 5 and 7
  app.useGlobalPipes(new ZodValidationPipe());
  app.useGlobalFilters(new ProblemDetailsFilter());
}
