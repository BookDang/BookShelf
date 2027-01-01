import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import tseslint from "typescript-eslint";

export default defineConfig([
  globalIgnores(["**/dist/"]),
  {
    files: ["**/*.ts"],
    extends: [js.configs.recommended, tseslint.configs.recommendedTypeChecked],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ regex: "(^|/)\\.\\.(/|$)", message: "Dùng @/ thay cho ../" }] },
      ],
      // Theo docs/naming-conventions.md
      "@typescript-eslint/naming-convention": [
        "error",
        { selector: ["variableLike", "classProperty", "classMethod"], format: ["camelCase"] },
        {
          selector: "variable",
          modifiers: ["const", "global"],
          format: ["camelCase", "UPPER_CASE"],
        },
        {
          selector: ["variable", "parameter", "classProperty"],
          types: ["boolean"],
          format: ["PascalCase"],
          prefix: ["is", "has", "can"],
        },
        { selector: "typeLike", format: ["PascalCase"] },
        {
          selector: "interface",
          format: ["PascalCase"],
          custom: { regex: "^I[A-Z]", match: false },
        },
      ],
    },
  },
]);
