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
    MAIL_FROM_NAME: 'Mamihub',
    MAIL_FROM_EMAIL: 'test@example.com',
    CLOUDINARY_URL: 'cloudinary://test:test@mamihub-test',
  };
}

describe('startup environment validation', () => {
  it('parses ports, booleans and defaults without requiring Supabase SDK keys', () => {
    expect(validateEnvironment(testEnvironment())).toMatchObject({
      PORT: 3000, MAIL_PORT: 587, MAIL_SECURE: false,
      EMAIL_VERIFICATION_RESEND_COOLDOWN: 60,
    });
  });
  it.each([
    ['DATABASE_URL', 'https://example.com'],
    ['FRONTEND_URL', '*'],
    ['FRONTEND_URL', 'https://example.com/private'],
    ['PORT', ''], ['PORT', '1.5'], ['PORT', '70000'],
    ['MAIL_SECURE', 'yes'], ['MAIL_FROM_EMAIL', 'invalid'],
    ['JWT_ACCESS_EXPIRES_IN', '0m'], ['JWT_REFRESH_EXPIRES_IN', 'forever'],
    ['CLOUDINARY_URL', 'cloudinary://mamihub-test'],
    ['JWT_ACCESS_SECRET', 'short'],
  ])('rejects invalid %s without exposing its value', (key, value) => {
    expect(() => validateEnvironment({ ...testEnvironment(), [key]: value })).toThrow(key);
  });
  it('requires independent JWT secrets', () => {
    const env = testEnvironment();
    env.JWT_REFRESH_SECRET = env.JWT_ACCESS_SECRET;
    expect(() => validateEnvironment(env)).toThrow('secrets must differ');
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
