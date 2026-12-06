import { resolve } from "node:path";
import { defineConfig, devices } from "@playwright/test";

// Service-role key and Stripe webhook secret are needed by the tests (never printed).
try {
  process.loadEnvFile(".env.local");
} catch {
  // CI provides the variables directly.
}

const port = 3200;
const baseURL = process.env.E2E_BASE_URL ?? `http://localhost:${port}`;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  expect: { timeout: 15_000 },
  fullyParallel: true,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: { baseURL, trace: "retain-on-failure", locale: "pl-PL" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  // Production build in end-to-end test mode (local e-mail outbox, VIES stub for "E2E…" numbers).
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: "npm run build && npm run start:standalone",
        url: `${baseURL}/pl`,
        reuseExistingServer: !process.env.CI,
        timeout: 600_000,
        env: { E2E_TEST_MODE: "1", E2E_OUTBOX_DIR: resolve(".e2e/outbox"), PORT: String(port), NEXT_PUBLIC_SITE_URL: baseURL },
      },
});
