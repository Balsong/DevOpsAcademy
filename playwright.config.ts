import { defineConfig, devices } from "@playwright/test";
const baseURL =
  process.env.PLAYWRIGHT_BASE_URL ||
  `http://127.0.0.1:4175${process.env.VITE_BASE_PATH || "/"}`;
export default defineConfig({
  testDir: "tests/e2e",
  workers: 1,
  timeout: 30000,
  use: { baseURL, trace: "retain-on-failure" },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "mobile",
      use: { ...devices["iPhone 13"], defaultBrowserType: "chromium" },
    },
    { name: "webkit", use: { ...devices["iPhone 13"] } },
    { name: "android", use: { ...devices["Pixel 7"] } },
  ],
  webServer: process.env.PLAYWRIGHT_BASE_URL
    ? undefined
    : {
        command: "npm run preview -- --port 4175 --strictPort --bypass-lock",
        url: baseURL,
        reuseExistingServer: false,
      },
});
