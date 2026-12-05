// Lint rules implementing docs/development/coding-conventions.md (section 9)
import { existsSync, readdirSync } from "node:fs";
import { builtinModules } from "node:module";
import { join } from "node:path";

import js from "@eslint/js";
import pluginQuery from "@tanstack/eslint-plugin-query";
import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import prettier from "eslint-config-prettier/flat";
import checkFile from "eslint-plugin-check-file";
import simpleImportSort from "eslint-plugin-simple-import-sort";
import globals from "globals";
import tseslint from "typescript-eslint";

const TS_FILES = ["**/*.{ts,tsx}"];
const WEB_FILES = ["apps/web/**/*.{ts,tsx}"];
const NODE_BUILTINS = builtinModules.filter((name) => !name.startsWith("_")).join("|");

// Section 4.1 of the conventions
const namingConvention = [
  "error",
  { selector: "default", format: ["camelCase"], leadingUnderscore: "allow" },
  { selector: "import", format: ["camelCase", "PascalCase"] },
  // UPPER_CASE: module constants; PascalCase: React components defined as constants
  { selector: "variable", format: ["camelCase", "UPPER_CASE", "PascalCase"] },
  {
    selector: "variable",
    types: ["boolean"],
    format: ["PascalCase"],
    prefix: ["is", "has", "can", "should"],
  },
  // Names chosen by the object being destructured (props, library results)
  { selector: "variable", modifiers: ["destructured"], format: null },
  { selector: "function", format: ["camelCase", "PascalCase"] },
  { selector: "parameter", format: ["camelCase"], leadingUnderscore: "allow" },
  { selector: "parameter", modifiers: ["destructured"], format: null },
  { selector: "typeLike", format: ["PascalCase"] },
  { selector: "interface", format: ["PascalCase"], custom: { regex: "^I[A-Z]", match: false } },
  {
    selector: "classProperty",
    modifiers: ["static", "readonly"],
    format: ["UPPER_CASE", "camelCase"],
  },
  // Keys of `as const` status objects (ON_LOAN) and fields shaped by external formats
  { selector: ["objectLiteralProperty", "objectLiteralMethod"], format: null },
  { selector: "typeProperty", format: ["camelCase", "UPPER_CASE"] },
  {
    selector: ["typeProperty", "objectLiteralProperty"],
    modifiers: ["requiresQuotes"],
    format: null,
  },
];

// Section 4.4: default exports only where the framework requires them
const NEXT_DEFAULT_EXPORT_FILES = [
  "apps/web/src/app/**/{page,layout,template,default,loading,error,global-error,not-found}.tsx",
  "**/*.config.{ts,mjs}",
  // Storybook reads the default export of its config and of every story file
  "apps/web/.storybook/*.ts",
  "apps/web/src/**/*.stories.tsx",
];
const noEnum = {
  selector: "TSEnumDeclaration",
  message: "Do not use TypeScript enum; use an `as const` object (coding conventions 4.2).",
};
const noDefaultExport = {
  selector: "ExportDefaultDeclaration",
  message: "Use named exports (coding conventions 4.4).",
};
// The API runs as ESM: a single-object relation typed with the entity class
// makes emitted decorator metadata touch that class before it is initialised
// when two entity files import each other (docs/architecture/database.md DB11)
const relationType = {
  selector:
    "PropertyDefinition:has(Decorator > CallExpression[callee.name=/^(ManyToOne|OneToOne)$/]) > TSTypeAnnotation > :not(TSTypeReference[typeName.name='Relation'], TSUnionType:has(TSTypeReference[typeName.name='Relation']))",
  message: "Type @ManyToOne and @OneToOne properties as Relation<Entity> (database.md DB11).",
};

// Section 4.4 and overview 6.3: other features are imported only through their index.ts
const FEATURES_DIR = "apps/web/src/features";
function listFeatures() {
  const dir = join(import.meta.dirname, FEATURES_DIR);
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name);
}
// ADR-0005 section 1: screens and modules use the shared components, so only
// components/ (and the provider in lib/react-aria/) import React Aria
const noReactAria = {
  group: ["react-aria-components", "react-aria-components/*"],
  message:
    "Use the components in @/components; only components/ imports React Aria (ADR-0005 section 1).",
};
function noDeepFeatureImports(ownFeature, extraPatterns = [noReactAria]) {
  const group = ["@/features/*/**"];
  if (ownFeature) group.push(`!@/features/${ownFeature}/**`);
  return [
    "error",
    {
      patterns: [
        {
          group,
          message: "Import another feature only through its index: @/features/<module>.",
        },
        ...extraPatterns,
      ],
    },
  ];
}

// Overview 6.4, rule 1: a shared component imports only from its own level or
// a lower one, and never from features/
const COMPONENT_LEVELS = ["atoms", "molecules", "organisms", "templates"];
function componentImports(level) {
  const higher = COMPONENT_LEVELS.slice(COMPONENT_LEVELS.indexOf(level) + 1);
  const patterns = [
    {
      group: ["@/features", "@/features/**"],
      message: "Shared components do not import from features/ (overview 6.4, rule 1).",
    },
  ];
  if (higher.length > 0) {
    patterns.push({
      regex: `^(@/components/|\\.\\./)(${higher.join("|")})(/|$)`,
      message:
        "A component imports only from its own Atomic Design level or a lower one (overview 6.4, rule 1).",
    });
  }
  return ["error", { patterns }];
}
// ADR-0003 section 3: the SDK in features/<module>/api/ takes an HttpClient
// from its caller, so the same code runs on the server and in the browser
const SDK_HTTP_MESSAGE =
  "The SDK takes an HttpClient from its caller; do not import serverHttp or browserHttp (ADR-0003 section 3).";
const noHttpClientInSdk = [
  { regex: "(^@|/)lib/api/http\\.(server|client)$", message: SDK_HTTP_MESSAGE },
  {
    regex: "(^@|/)lib/api(/index)?$",
    importNames: ["browserHttp", "serverHttp"],
    message: SDK_HTTP_MESSAGE,
  },
];

export default defineConfig([
  globalIgnores([
    "**/node_modules/",
    "**/dist/",
    "**/.next/",
    "**/coverage/",
    "**/next-env.d.ts",
    "**/storybook-static/",
    "**/test-results/",
    "**/playwright-report/",
  ]),

  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: { allowDefaultProject: ["*.mjs"] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    linterOptions: { reportUnusedDisableDirectives: "error" },
  },
  {
    files: ["**/*.{js,mjs,cjs}"],
    extends: [tseslint.configs.disableTypeChecked],
  },

  // TypeScript rules and naming
  {
    files: TS_FILES,
    rules: {
      "@typescript-eslint/naming-convention": namingConvention,
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/no-non-null-assertion": "error",
      "no-restricted-syntax": ["error", noEnum, noDefaultExport],
    },
  },
  {
    files: ["apps/api/src/**/*.ts"],
    rules: { "no-restricted-syntax": ["error", noEnum, noDefaultExport, relationType] },
  },
  {
    files: NEXT_DEFAULT_EXPORT_FILES,
    rules: { "no-restricted-syntax": ["error", noEnum] },
  },

  // Import order (section 4.4)
  {
    plugins: { "simple-import-sort": simpleImportSort },
    rules: {
      "simple-import-sort/imports": [
        "error",
        {
          groups: [
            ["^\\u0000"],
            [`^node:`, `^(${NODE_BUILTINS})(/|$)`],
            ["^@?\\w"],
            ["^@bookshelf/"],
            ["^@/"],
            ["^\\."],
          ],
        },
      ],
      "simple-import-sort/exports": "error",
    },
  },

  // File and folder names (section 3)
  {
    files: ["apps/**/*.{ts,tsx}", "packages/**/*.ts"],
    plugins: { "check-file": checkFile },
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        { "**/*.{ts,tsx}": "KEBAB_CASE" },
        { ignoreMiddleExtensions: true },
      ],
      "check-file/folder-naming-convention": ["error", { "**/": "KEBAB_CASE" }],
    },
  },
  {
    // Storybook looks for its config in a folder with this fixed name
    files: ["apps/web/.storybook/*.ts"],
    rules: { "check-file/folder-naming-convention": "off" },
  },
  {
    // React components: PascalCase.tsx, named like the exported component
    files: ["apps/web/src/**/*.tsx"],
    ignores: ["apps/web/src/app/**"],
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        { "**/*.tsx": "PASCAL_CASE" },
        { ignoreMiddleExtensions: true },
      ],
    },
  },
  {
    // Hooks: useXxx.ts (index.ts re-exports the hooks)
    files: ["apps/web/src/**/hooks/**/*.ts"],
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        { "**/*.ts": "@(index|use+([A-Z])*([a-zA-Z0-9]))" },
        { ignoreMiddleExtensions: true },
      ],
    },
  },
  {
    // Next.js App Router folders: [id], (group), @slot, _private
    files: ["apps/web/src/app/**/*.{ts,tsx}"],
    rules: {
      "check-file/folder-naming-convention": ["error", { "**/": "NEXT_JS_APP_ROUTER_CASE" }],
    },
  },
  {
    // Migration names are generated by the TypeORM CLI: <timestamp>-<DescriptionInPascalCase>
    files: ["apps/api/src/database/migrations/*.ts"],
    rules: {
      "check-file/filename-naming-convention": [
        "error",
        { "**/*.ts": "+([0-9])-+([A-Z])*([a-zA-Z0-9])" },
      ],
    },
  },

  // Web: Next.js rules
  // eslint-config-next targets every file by default; keep it inside apps/web.
  // Its ignore-only entry is dropped: build folders are ignored globally above.
  ...nextVitals
    .filter((config) => config.rules || config.plugins)
    .map((config) => ({ ...config, files: WEB_FILES })),
  // TanStack Query rules (ADR-0003 section 1)
  ...pluginQuery.configs["flat/recommended"].map((config) => ({ ...config, files: WEB_FILES })),
  {
    files: WEB_FILES,
    languageOptions: { globals: globals.browser },
    settings: { next: { rootDir: "apps/web/" }, react: { version: "19.3" } },
    rules: { "no-restricted-imports": noDeepFeatureImports() },
  },
  // A feature may import its own folders through @/features/<self>/...
  // Its api/ folder keeps that rule and adds the SDK one (a later config
  // replaces the options of no-restricted-imports, it does not merge them).
  ...listFeatures().flatMap((feature) => [
    {
      files: [`${FEATURES_DIR}/${feature}/**/*.{ts,tsx}`],
      rules: { "no-restricted-imports": noDeepFeatureImports(feature) },
    },
    {
      files: [`${FEATURES_DIR}/${feature}/api/**/*.{ts,tsx}`],
      rules: {
        "no-restricted-imports": noDeepFeatureImports(feature, [noReactAria, ...noHttpClientInSdk]),
      },
    },
  ]),
  ...COMPONENT_LEVELS.map((level) => ({
    files: [`apps/web/src/components/${level}/**/*.{ts,tsx}`],
    rules: { "no-restricted-imports": componentImports(level) },
  })),
  {
    files: ["apps/web/src/lib/react-aria/**/*.{ts,tsx}"],
    rules: { "no-restricted-imports": noDeepFeatureImports(undefined, []) },
  },

  prettier,
]);
