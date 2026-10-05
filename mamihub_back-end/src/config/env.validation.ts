import { isEmail } from 'class-validator';

/** Validate startup configuration without including supplied values in errors. */
export function validateEnvironment(input: Record<string, unknown>): Record<string, unknown> {
  const config = { ...input };
  const errors: string[] = [];
  const required = (key: string): string => {
    const value = input[key];
    if (typeof value !== 'string' || !value.trim()) {
      errors.push(`${key} is required`);
      return '';
    }
    return value;
  };
  const url = (key: string, protocols: string[]): URL | undefined => {
    const value = required(key);
    try {
      const parsed = new URL(value);
      if (!protocols.includes(parsed.protocol) || !parsed.hostname) throw new Error();
      return parsed;
    } catch {
      errors.push(`${key} must be a valid ${protocols.join('/')} URL`);
      return undefined;
    }
  };
  const integer = (key: string, fallback: number, min: number, max: number): void => {
    const value = input[key] ?? fallback;
    const parsed = Number(value);
    if ((typeof value !== 'string' && typeof value !== 'number') || String(value).trim() === '' || !Number.isInteger(parsed) || parsed < min || parsed > max) {
      errors.push(`${key} must be an integer between ${min} and ${max}`);
    }
    config[key] = parsed;
  };
  const duration = (key: string, fallback: string): void => {
    const value = input[key] ?? fallback;
    const match = typeof value === 'string' ? /^([1-9]\d*)(s|m|h|d)$/.exec(value) : null;
    const units: Record<string, number> = { s: 1, m: 60, h: 3600, d: 86400 };
    const seconds = match ? Number(match[1]) * units[match[2]] : NaN;
    if (!Number.isSafeInteger(seconds) || seconds > 365 * 86400) {
      errors.push(`${key} must be a positive duration with s, m, h or d suffix`);
    }
    config[key] = value;
  };

  config.NODE_ENV = input.NODE_ENV ?? 'development';
  if (!['development', 'test', 'production'].includes(String(config.NODE_ENV))) errors.push('NODE_ENV is invalid');
  integer('PORT', 3000, 1, 65535);
  url('DATABASE_URL', ['postgres:', 'postgresql:']);
  const frontend = url('FRONTEND_URL', ['http:', 'https:']);
  if (frontend && (frontend.username || frontend.password || frontend.pathname !== '/' || frontend.search || frontend.hash)) {
    errors.push('FRONTEND_URL must be an origin without credentials, path, query or fragment');
  }
  if (config.NODE_ENV === 'production' && frontend?.protocol !== 'https:') errors.push('FRONTEND_URL must use HTTPS in production');
  const access = required('JWT_ACCESS_SECRET');
  const refresh = required('JWT_REFRESH_SECRET');
  for (const key of ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET']) {
    if (typeof input[key] !== 'string' || input[key].length < 32) errors.push(`${key} must contain at least 32 characters`);
  }
  if (access && access === refresh) errors.push('JWT access and refresh secrets must differ');
  duration('JWT_ACCESS_EXPIRES_IN', '15m');
  duration('JWT_REFRESH_EXPIRES_IN', '7d');
  required('GOOGLE_CLIENT_ID');
  required('MAIL_HOST');
  integer('MAIL_PORT', 587, 1, 65535);
  const secure = input.MAIL_SECURE ?? 'false';
  if (secure !== 'true' && secure !== 'false' && typeof secure !== 'boolean') errors.push('MAIL_SECURE must be true or false');
  config.MAIL_SECURE = secure === true || secure === 'true';
  required('MAIL_USER');
  required('MAIL_PASSWORD');
  required('MAIL_FROM_NAME');
  if (!isEmail(required('MAIL_FROM_EMAIL'))) errors.push('MAIL_FROM_EMAIL must be an email address');
  duration('EMAIL_VERIFICATION_EXPIRES_IN', '15m');
  integer('EMAIL_VERIFICATION_RESEND_COOLDOWN', 60, 1, 86400);
  duration('PASSWORD_RESET_EXPIRES_IN', '15m');
  const cloudinary = url('CLOUDINARY_URL', ['cloudinary:']);
  if (cloudinary && (!cloudinary.username || !cloudinary.password)) errors.push('CLOUDINARY_URL must include API key and secret');

  // Supabase SDK keys are optional: PostgreSQL access uses DATABASE_URL.
  config.PROVINCES_API_BASE_URL = input.PROVINCES_API_BASE_URL ?? 'https://provinces.open-api.vn/api/v2';
  try {
    const provider = new URL(String(config.PROVINCES_API_BASE_URL));
    if (provider.protocol !== 'https:' || provider.username || provider.password || provider.search || provider.hash) throw new Error();
  } catch { errors.push('PROVINCES_API_BASE_URL must be an HTTPS URL without credentials'); }
  config.PHOTON_API_BASE_URL = input.PHOTON_API_BASE_URL ?? 'https://photon.komoot.io';
  try {
    const provider = new URL(String(config.PHOTON_API_BASE_URL));
    if (provider.protocol !== 'https:' || provider.username || provider.password || provider.search || provider.hash) throw new Error();
  } catch { errors.push('PHOTON_API_BASE_URL must be an HTTPS URL without credentials'); }
  if (errors.length) throw new Error(`Invalid Mamihub configuration: ${errors.join('; ')}`);
  return config;
}
