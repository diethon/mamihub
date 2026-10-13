import { defineConfig } from '@playwright/test';
import config from './playwright.admin.config';
export default defineConfig({ ...config, testMatch: 'admin-completion.spec.ts' });
