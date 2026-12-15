import { defineConfig, devices } from "@playwright/test";

// Runs against production by default; E2E_BASE_URL points it elsewhere. Credentials come from apps/app/.env.
export default defineConfig({
  testDir: "e2e",
  testMatch: "*.e2e.ts",
  timeout: 60_000,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "https://ln1.one",
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
