import { defineConfig } from '@playwright/test';
import pricingConfig from './playwright.pricing.config';

// Current REST-backed screens with mocked providers, suitable for pre-deploy QA.
export default defineConfig({ ...pricingConfig, testMatch: [
  'pricing.spec.ts', 'auth-admin.spec.ts', 'orders.spec.ts',
  'admin-portal.spec.ts', 'admin-completion.spec.ts', 'information.spec.ts', 'privacy-session.spec.ts',
] });
