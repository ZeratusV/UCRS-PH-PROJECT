import { defineConfig } from "@playwright/test";

// One run id for every test file, so test accounts can be told apart from real ones.
process.env.QA_RUN ||= String(Date.now()).slice(-8);

export default defineConfig({
  testDir: "e2e",
  // Every test shares one database, so they run one after another.
  workers: 1,
  fullyParallel: false,
  timeout: 90_000,
  expect: { timeout: 10_000 },
  reporter: [["list"], ["json", { outputFile: "test-results/report.json" }]],
  globalSetup: "./e2e/global-setup.mjs",
  use: { baseURL: "http://localhost:3105", trace: "retain-on-failure", screenshot: "only-on-failure", viewport: { width: 1440, height: 900 } },
  webServer: {
    command: "npx next start -p 3105",
    url: "http://localhost:3105/login",
    reuseExistingServer: false,
    timeout: 60_000,
  },
});
