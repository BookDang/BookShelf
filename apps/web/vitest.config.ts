import { createRequire } from "node:module";

import { defineConfig } from "vitest/config";

const require = createRequire(import.meta.url);

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      // "server-only" throws outside React Server Components; tests run server
      // modules directly, so they get the package's empty server entry
      "server-only": require.resolve("server-only").replace(/index\.js$/, "empty.js"),
    },
  },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    // Component tests choose happy-dom in their first line (ADR-0005 section 5)
    setupFiles: ["./vitest.setup.ts"],
  },
});
