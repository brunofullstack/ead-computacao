import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://localhost:${port}`;
const databaseUrl = process.env.TEST_DATABASE_URL ?? "postgres://ead:ead@localhost:5434/ead_test";
// Also read by the tests, to prepare data.
process.env.TEST_DATABASE_URL = databaseUrl;

export default defineConfig({
  testDir: "e2e",
  forbidOnly: Boolean(process.env.CI),
  reporter: process.env.CI ? [["github"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    locale: "pt-BR",
    trace: "retain-on-failure",
    // The tests must not count as visits in Google Analytics.
    launchOptions: { args: ["--host-resolver-rules=MAP *.googletagmanager.com ~NOTFOUND"] },
    // Set to "chrome" where Playwright's own browser is not supported (Ubuntu 20.04).
    channel: process.env.PLAYWRIGHT_CHANNEL,
  },
  projects: [
    { name: "content", testMatch: /\.setup\.ts/ },
    { name: "desktop", use: { ...devices["Desktop Chrome"] }, dependencies: ["content"] },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      testMatch: /accessibility/,
      dependencies: ["content"],
    },
    {
      name: "dark",
      use: { ...devices["Desktop Chrome"], colorScheme: "dark" },
      testMatch: /accessibility/,
      dependencies: ["content"],
    },
  ],
  webServer: {
    command: `pnpm --filter @ead/db migrate && pnpm --filter @ead/db seed && pnpm build && pnpm start --port ${port}`,
    url: baseURL,
    timeout: 180_000,
    env: {
      DATABASE_URL: databaseUrl,
      BETTER_AUTH_URL: baseURL,
      BETTER_AUTH_SECRET: "only-for-tests-only-for-tests-only-for-tests",
      SMTP_URL: "smtp://localhost:1025",
      MAIL_FROM: "e2e@example.com",
      ADMIN_EMAILS: "admin-e2e@example.com",
    },
  },
});
