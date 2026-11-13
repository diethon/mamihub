import { validateEnvironment } from './env.validation.js';

export function testEnvironment(): Record<string, string> {
  return {
    NODE_ENV: 'test',
    DATABASE_URL: 'postgresql://test:test@localhost:5432/mamihub_test',
    FRONTEND_URL: 'http://localhost:5173',
    JWT_ACCESS_SECRET: 'test-access-secret-with-at-least-32-characters',
    JWT_REFRESH_SECRET: 'test-refresh-secret-with-at-least-32-characters',
    GOOGLE_CLIENT_ID: 'test.apps.googleusercontent.com',
    MAIL_HOST: 'localhost',
    MAIL_USER: 'test@example.com',
    MAIL_PASSWORD: 'test-only',
    MAIL_FROM_NAME: 'MamiHub',
    MAIL_FROM_EMAIL: 'test@example.com',
    CLOUDINARY_URL: 'cloudinary://test:test@mamihub-test',
  };
}

describe('startup environment validation', () => {
  it('allows an optional internal social-preview shell URL and rejects unsafe configuration without exposing it', () => {
    expect(validateEnvironment(testEnvironment()).SOCIAL_PREVIEW_TEMPLATE_URL).toBeUndefined();
    expect(validateEnvironment({ ...testEnvironment(), SOCIAL_PREVIEW_TEMPLATE_URL: 'http://frontend:8080/index.html' }).SOCIAL_PREVIEW_TEMPLATE_URL).toBe('http://frontend:8080/index.html');
    for (const source of ['file:///private/index.html', 'http://secret:password@frontend/index.html', 'http://frontend/index.html?secret=value', 'http://frontend/index.html#fragment', 42, 0, false, null]) {
      expect(() => validateEnvironment({ ...testEnvironment(), SOCIAL_PREVIEW_TEMPLATE_URL: source })).toThrow('SOCIAL_PREVIEW_TEMPLATE_URL must be an HTTP(S) URL without credentials, query or fragment');
    }
  });
  it('keeps new reply/support settings optional and normalizes only single configured mailboxes', () => {
    expect(validateEnvironment(testEnvironment())).toMatchObject({ MAIL_REPLY_TO: undefined, SUPPORT_EMAIL: undefined });
    expect(validateEnvironment({ ...testEnvironment(), MAIL_REPLY_TO: '', SUPPORT_EMAIL: '  ' })).toMatchObject({ MAIL_REPLY_TO: undefined, SUPPORT_EMAIL: undefined });
    expect(validateEnvironment({ ...testEnvironment(), MAIL_REPLY_TO: ' support@example.test ', SUPPORT_EMAIL: 'help@example.test' })).toMatchObject({ MAIL_REPLY_TO: 'support@example.test', SUPPORT_EMAIL: 'help@example.test' });
    expect(validateEnvironment({ ...testEnvironment(), NODE_ENV: 'production', FRONTEND_URL: 'https://app.example.test' })).toMatchObject({ MAIL_REPLY_TO: undefined, SUPPORT_EMAIL: undefined });
  });
  it.each(['MAIL_REPLY_TO', 'SUPPORT_EMAIL'])('rejects invalid %s without leaking config values/credentials', key => {
    for (const value of [42, null, 'one@example.test,two@example.test', 'one@example.test\r\nBcc: secret@example.test', 'mailto:secret@example.test']) {
      try {
        validateEnvironment({ ...testEnvironment(), MAIL_PASSWORD: 'smtp-secret-fixture', [key]: value });
        expect.fail('Expected invalid email config to fail');
      } catch (error) {
        expect(String(error)).toContain(`${key} must be an email address`);
        expect(String(error)).not.toMatch(/smtp-secret-fixture|secret@example|one@example|Bcc|mailto/);
      }
    }
  });
  it('parses ports, booleans and defaults without requiring Supabase SDK keys', () => {
    expect(validateEnvironment(testEnvironment())).toMatchObject({
      PORT: 3000, TRUST_PROXY_HOPS: 0, MAIL_PORT: 587, MAIL_SECURE: false,
      EMAIL_VERIFICATION_RESEND_COOLDOWN: 60,
      EXTERNAL_MARKET_CACHE_TTL_MINUTES: 1440,
    });
  });
  it.each([
    ['DATABASE_URL', 'https://example.com'],
    ['FRONTEND_URL', '*'],
    ['FRONTEND_URL', 'https://example.com/private'],
    ['PORT', ''], ['PORT', '1.5'], ['PORT', '70000'],
    ['TRUST_PROXY_HOPS', '-1'], ['TRUST_PROXY_HOPS', 'true'], ['TRUST_PROXY_HOPS', '6'],
    ['MAIL_SECURE', 'yes'], ['MAIL_FROM_EMAIL', 'invalid'],
    ['MAIL_REPLY_TO', 'invalid'], ['SUPPORT_EMAIL', 'mailto:support@example.test'],
    ['JWT_ACCESS_EXPIRES_IN', '0m'], ['JWT_REFRESH_EXPIRES_IN', 'forever'],
    ['CLOUDINARY_URL', 'cloudinary://mamihub-test'],
    ['JWT_ACCESS_SECRET', 'short'],
    ['EXTERNAL_MARKET_CACHE_TTL_MINUTES', '0'],
    ['EXTERNAL_MARKET_CACHE_TTL_MINUTES', '1.5'],
    ['EXTERNAL_MARKET_CACHE_TTL_MINUTES', '525601'],
    ['EXTERNAL_MARKET_MAX_RESULTS', '0'],
    ['EXTERNAL_MARKET_MAX_RESULTS', '51'],
    ['EXTERNAL_MARKET_PROVIDER', 'unknown'],
    ['MARKET_SEARCH_ENGINE', 'native'], ['MARKET_SEARCH_TIMEOUT_MS', '30000'], ['MARKET_SEARCH_TIMEOUT_MS', '99'],
    ['OPENROUTER_REASONING_ENABLED', 'yes'],
    ['MARKET_SEARCH_DEBUG', 'yes'], ['MARKET_SOURCE_VERIFICATION_ENABLED', 'yes'],
  ])('rejects invalid %s without exposing its value', (key, value) => {
    expect(() => validateEnvironment({ ...testEnvironment(), [key]: value })).toThrow(key);
  });
  it('requires independent JWT secrets', () => {
    const env = testEnvironment();
    env.JWT_REFRESH_SECRET = env.JWT_ACCESS_SECRET;
    expect(() => validateEnvironment(env)).toThrow('secrets must differ');
  });
  it('allows web search with shared key/base URL and validates provider-specific configuration', () => {
    expect(validateEnvironment({ ...testEnvironment(), EXTERNAL_MARKET_ENABLED: 'true', EXTERNAL_MARKET_PROVIDER: 'openrouter_web_search', OPENROUTER_SEARCH_MODEL: 'configured/tool-model' })).toMatchObject({ EXTERNAL_MARKET_ENABLED: true, EXTERNAL_MARKET_MAX_RESULTS: 5, EXTERNAL_MARKET_TIMEOUT_MS: 15000, MARKET_SEARCH_TIMEOUT_MS: 15000, MARKET_SEARCH_ENGINE: 'exa', MARKET_SEARCH_DEBUG: false, MARKET_SOURCE_VERIFICATION_ENABLED: true });
    expect(() => validateEnvironment({ ...testEnvironment(), EXTERNAL_MARKET_ENABLED: 'true', EXTERNAL_MARKET_PROVIDER: 'http_json' })).toThrow('EXTERNAL_MARKET_BASE_URL');
    expect(() => validateEnvironment({ ...testEnvironment(), EXTERNAL_MARKET_ENABLED: 'true', EXTERNAL_MARKET_MAX_RESULTS: '9' })).toThrow('<=8');
    expect(validateEnvironment({ ...testEnvironment(), EXTERNAL_MARKET_TIMEOUT_MS: '8000' }).MARKET_SEARCH_TIMEOUT_MS).toBe(8000);
    expect(validateEnvironment({ ...testEnvironment(), EXTERNAL_MARKET_TIMEOUT_MS: '8000', MARKET_SEARCH_TIMEOUT_MS: '15000' }).MARKET_SEARCH_TIMEOUT_MS).toBe(15000);
  });
  it('reports missing keys without printing credentials', () => {
    const env: Record<string, string> = { ...testEnvironment(), MAIL_USER: '', DATABASE_URL: 'sensitive-invalid-url' };
    try { validateEnvironment(env); throw new Error('Expected rejection'); }
    catch (error) {
      expect(error).toBeInstanceOf(Error);
      expect(String(error)).toContain('MAIL_USER');
      expect(String(error)).not.toContain('sensitive-invalid-url');
      expect(String(error)).not.toContain(env.JWT_ACCESS_SECRET);
    }
  });
  it('rejects HTTP frontend origins in production', () => {
    expect(() => validateEnvironment({ ...testEnvironment(), NODE_ENV: 'production' })).toThrow('HTTPS');
  });
});
