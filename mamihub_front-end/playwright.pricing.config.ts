import { defineConfig } from '@playwright/test';

// Real form + mocked REST responses. No backend, database or OpenRouter calls.
export default defineConfig({
  testDir: './tests', testMatch: 'pricing.spec.ts', workers: 1,
  timeout: 60000, expect: { timeout: 15000 }, reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4174', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: {
    command: `"${process.execPath}" node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4174 --strictPort`,
    url: 'http://127.0.0.1:4174', reuseExistingServer: false,
  },
});
