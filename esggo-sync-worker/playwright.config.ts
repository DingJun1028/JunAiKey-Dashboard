import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  testMatch: /.*\.spec\.ts/,
  use: {
    baseURL: process.env.E2E_BASE_URL ?? 'http://localhost:8787',
    headless: true,
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'npm run dev',
        port: 8787,
        reuseExistingServer: !process.env.CI,
        timeout: 120000,
      },
});