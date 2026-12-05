import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    // Unit tests (*.spec.ts) and integration tests on PostgreSQL
    // (*.integration.spec.ts) — docs/testing/test-plan.md section 3
    include: ["src/**/*.spec.ts"],
    coverage: {
      provider: "v8",
      // The business logic of NFR-06-02: the business and read-only modules of
      // overview section 5, without their wiring and table mapping
      include: ["src/{auth,catalog,inventory,members,loans,loan-policies,search,reports}/**/*.ts"],
      exclude: ["**/*.spec.ts", "**/*.module.ts", "**/entities/**"],
      reporter: ["text-summary", "html"],
      thresholds: { lines: 70 },
    },
  },
});
