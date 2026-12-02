import { defineConfig, devices } from "@playwright/test";
const baseURL = process.env.CONSENT_TEST_URL || "http://127.0.0.1:3127";
export default defineConfig({
  testDir: "./tests/e2e", testMatch: "analytics-consent.spec.ts", workers: 1, timeout: 60_000,
  expect: { timeout: 15_000 }, reporter: "list", outputDir: "test-results-consent",
  use: { baseURL, screenshot: "only-on-failure", trace: "off" },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"], viewport: { width: 1365, height: 900 } } },
    { name: "mobile", use: { ...devices["iPhone SE"] } },
  ],
  webServer: process.env.CONSENT_TEST_URL ? undefined : {
    command: "npm run start -- --hostname 127.0.0.1 --port 3127", url: baseURL, reuseExistingServer: false,
  },
});
