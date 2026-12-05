import { defineConfig, devices } from "@playwright/test";

const WEB_URL = "http://127.0.0.1:3000";
const isCI = Boolean(process.env.CI);

// End-to-end level (docs/testing/test-plan.md section 3.3): the built web app
// and API on the migrated PostgreSQL, used through a real browser. Build first
// (pnpm build); locally the database of #17 must be running and migrated.
export default defineConfig({
  testDir: "./tests",
  forbidOnly: isCI,
  // A test that passes only on a second try is a bug to fix, not to hide
  retries: 0,
  reporter: isCI ? [["github"], ["list"]] : "list",
  use: {
    baseURL: WEB_URL,
    locale: "vi-VN",
    timezoneId: "Asia/Ho_Chi_Minh",
    trace: "retain-on-failure",
  },
  // Staff screens target 1280 px and up (NFR-07-04); member screens get their
  // own project when the first member flow arrives
  projects: [{ name: "desktop", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      // Reads apps/api/.env locally; CI sets the environment
      command: "node dist/main.js",
      cwd: "../apps/api",
      url: "http://127.0.0.1:4000/api/health",
      reuseExistingServer: !isCI,
    },
    {
      // The standalone server, as on the servers (start-web.mjs)
      command: "node start-web.mjs",
      url: `${WEB_URL}/login`,
      reuseExistingServer: !isCI,
    },
  ],
});
