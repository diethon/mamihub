import { ConfigService } from '@nestjs/config';
import { validateEnvironment } from '../../config/env.validation.js';
import { pricingConfig } from './pricing.config.js';

const environment = {
  NODE_ENV: 'test', DATABASE_URL: 'postgresql://test:test@localhost/test', FRONTEND_URL: 'http://localhost:5173',
  JWT_ACCESS_SECRET: 'test-access-secret-at-least-32-characters', JWT_REFRESH_SECRET: 'test-refresh-secret-at-least-32-characters',
  GOOGLE_CLIENT_ID: 'test.apps.googleusercontent.com', MAIL_HOST: 'localhost', MAIL_USER: 'test@example.com', MAIL_PASSWORD: 'test-only',
  MAIL_FROM_NAME: 'Test', MAIL_FROM_EMAIL: 'test@example.com', CLOUDINARY_URL: 'cloudinary://test:test@test',
};
describe('pricing configuration', () => {
  it('works without API credentials and reads configurable model/provider', () => {
    const config = new ConfigService(validateEnvironment({ ...environment, OPENROUTER_MODEL: 'paid/model', AI_PRICING_PROVIDER: 'future-adapter', AI_PRICING_ENABLED: 'false' }));
    expect(pricingConfig(config)).toMatchObject({ enabled: false, provider: 'future-adapter', model: 'paid/model', timeoutMs: 10000, apiKey: '' });
  });
  it('defaults reasoning off and correctly parses the string false/true values', () => {
    expect(pricingConfig(new ConfigService(validateEnvironment(environment))).reasoningEnabled).toBe(false);
    expect(pricingConfig(new ConfigService(validateEnvironment({ ...environment, OPENROUTER_REASONING_ENABLED: 'false' }))).reasoningEnabled).toBe(false);
    expect(pricingConfig(new ConfigService(validateEnvironment({ ...environment, OPENROUTER_REASONING_ENABLED: 'true' }))).reasoningEnabled).toBe(true);
  });
  it.each([
    { AI_PRICING_ENABLED: 'yes' }, { AI_PRICING_TIMEOUT_MS: '0' }, { AI_PRICING_TIMEOUT_MS: '9999999' },
    { OPENROUTER_BASE_URL: 'https://secret:secret@example.com' }, { OPENROUTER_RESPONSE_FORMAT: 'regex' },
    { EXTERNAL_MARKET_ENABLED: 'yes' }, { EXTERNAL_MARKET_TIMEOUT_MS: '0' }, { AI_PRICING_MIN_INTERNAL_COMPARABLES: '0' },
    { EXTERNAL_MARKET_BASE_URL: 'https://secret:secret@example.com/search' },
    { EXTERNAL_MARKET_BASE_URL: 42 },
  ])('rejects unsafe or invalid configuration without exposing values', value => {
    expect(() => validateEnvironment({ ...environment, ...value })).toThrow('Invalid MamiHub configuration');
  });
  it('keeps external search opt-in and permits baseline-only deployment without an API', () => {
    expect(validateEnvironment(environment)).toMatchObject({ EXTERNAL_MARKET_ENABLED: false, EXTERNAL_MARKET_PROVIDER: 'openrouter_web_search', EXTERNAL_MARKET_BASE_URL: '', AI_PRICING_MIN_INTERNAL_COMPARABLES: 5 });
    expect(validateEnvironment({ ...environment, EXTERNAL_MARKET_ENABLED: 'true' })).toMatchObject({ EXTERNAL_MARKET_ENABLED: true });
  });
});
