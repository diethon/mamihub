import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests', testMatch: 'api-integration.spec.ts', workers: 1, fullyParallel: false,
  timeout: 60_000, expect: { timeout: 15_000 }, reporter: 'list',
  use: { baseURL: 'http://127.0.0.1:4173', trace: 'retain-on-failure', screenshot: 'only-on-failure' },
  webServer: [
    { command: `"${process.execPath}" test/browser-server.mjs`, cwd: '../mamihub_back-end', url: 'http://127.0.0.1:3100/api', reuseExistingServer: false, timeout: 60_000 },
    { command: `"${process.execPath}" node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173 --strictPort`, url: 'http://127.0.0.1:4173', reuseExistingServer: false },
  ],
});
