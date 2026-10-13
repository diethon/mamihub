import { defineConfig } from '@playwright/test';
import pricingConfig from './playwright.pricing.config';

export default defineConfig({ ...pricingConfig, testMatch: 'auth-admin.spec.ts' });
