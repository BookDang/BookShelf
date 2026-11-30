import { z } from "zod";

// A class that carries a Zod schema, so the global ZodValidationPipe knows how
// to check a @Body(), @Query() or @Param() typed with it:
//
//   class CreateLoanBody extends createSchemaClass(createLoanInputSchema) {}
//   create(@Body() body: CreateLoanBody) {...}
//
// The handler receives the parsed data (trimmed, defaults applied, unknown
// fields removed), typed as the schema output.
export type SchemaClass<T extends z.ZodType> = {
  new (): z.output<T>;
  readonly schema: T;
};

export function createSchemaClass<T extends z.ZodType>(schema: T): SchemaClass<T> {
  class WithSchema {
    static readonly schema = schema;
  }
  return WithSchema as unknown as SchemaClass<T>;
}

export function getSchema(metatype: unknown): z.ZodType | undefined {
  if (typeof metatype !== "function" || !("schema" in metatype)) return undefined;
  return metatype.schema instanceof z.ZodType ? metatype.schema : undefined;
}
