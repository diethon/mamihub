import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: './tests',
  testMatch: 'checkout-a11y-privacy.spec.ts',
  workers: 1,
  timeout: 30000,
  expect: { timeout: 10000 },
  reporter: 'list',
  use: {
    baseURL: 'http://127.0.0.1:4188',
    screenshot: 'only-on-failure',
    trace: 'off',
  },
  webServer: {
    command: `"${process.execPath}" node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4188 --strictPort`,
    url: 'http://127.0.0.1:4188',
    reuseExistingServer: false,
    timeout: 30000,
  },
});
