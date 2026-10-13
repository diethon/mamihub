import { defineConfig } from '@playwright/test';
import config from './playwright.auth.config';
export default defineConfig({ ...config, testMatch: 'admin-portal.spec.ts' });
