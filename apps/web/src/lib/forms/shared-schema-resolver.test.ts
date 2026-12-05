import { describe, expect, it } from "vitest";
import { z } from "zod";

import { sharedSchemaResolver } from "./shared-schema-resolver";

const schema = z.object({
  email: z.string().trim().min(1).pipe(z.email()),
  copies: z.array(z.object({ code: z.string().min(1) })),
});
type Input = z.input<typeof schema>;

const OPTIONS = { fields: {}, shouldUseNativeValidation: false } as const;

describe("sharedSchemaResolver", () => {
  it("returns the parsed values when the schema accepts them", async () => {
    const resolver = sharedSchemaResolver(schema);

    const result = await resolver({ email: " an@example.com ", copies: [] }, undefined, OPTIONS);

    expect(result).toEqual({ values: { email: "an@example.com", copies: [] }, errors: {} });
  });

  it("gives the Vietnamese sentences of toFieldErrors, nested like the form", async () => {
    const resolver = sharedSchemaResolver(schema);
    const input: Input = { email: "an@", copies: [{ code: "" }] };

    const result = await resolver(input, undefined, OPTIONS);

    expect(result.values).toEqual({});
    expect(result.errors).toMatchObject({
      email: { type: "INVALID_FORMAT", message: "Email không đúng định dạng" },
      copies: [{ code: { type: "REQUIRED", message: "Vui lòng nhập thông tin này" } }],
    });
  });
});
