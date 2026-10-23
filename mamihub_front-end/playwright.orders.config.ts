import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests', testMatch: 'orders.spec.ts', workers: 1, timeout: 60000,
  expect: { timeout: 15000 }, reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4176', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: { command: `"${process.execPath}" node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4176 --strictPort`, url: 'http://127.0.0.1:4176', reuseExistingServer: false },
});
