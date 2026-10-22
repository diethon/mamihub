import { defineConfig } from '@playwright/test';

const remote = process.env.MARKETPLACE_QA_URL;
export default defineConfig({
  testDir: './tests', testMatch: ['current-marketplace.spec.ts', 'admin-feedback.spec.ts'], workers: 1,
  outputDir: '../.tmp/current-ui-qa/playwright-current',
  timeout: 45_000, expect: { timeout: 15_000 }, reporter: 'list',
  use: { baseURL: remote || 'http://127.0.0.1:4179', screenshot: 'only-on-failure', trace: 'retain-on-failure' },
  webServer: remote ? undefined : {
    command: `"${process.execPath}" node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4179 --strictPort`,
    url: 'http://127.0.0.1:4179', reuseExistingServer: false,
  },
});
