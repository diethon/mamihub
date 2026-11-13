import { isEmail } from 'class-validator';
import { AI_PRICING_DEFAULTS } from '../modules/pricing/pricing.config.js';
import { EXTERNAL_MARKET_DEFAULTS, EXTERNAL_MARKET_PROVIDERS, MARKET_SEARCH_ENGINES } from '../modules/pricing/external-market.config.js';
import { PRICING_POLICY } from '../modules/pricing/pricing.policy.js';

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
  integer('TRUST_PROXY_HOPS', 0, 0, 5);
  url('DATABASE_URL', ['postgres:', 'postgresql:']);
  const frontend = url('FRONTEND_URL', ['http:', 'https:']);
  if (frontend && (frontend.username || frontend.password || frontend.pathname !== '/' || frontend.search || frontend.hash)) {
    errors.push('FRONTEND_URL must be an origin without credentials, path, query or fragment');
  }
  if (config.NODE_ENV === 'production' && frontend?.protocol !== 'https:') errors.push('FRONTEND_URL must use HTTPS in production');
  const templateSource = input.SOCIAL_PREVIEW_TEMPLATE_URL;
  config.SOCIAL_PREVIEW_TEMPLATE_URL = templateSource === undefined || templateSource === '' ? undefined : templateSource;
  if (config.SOCIAL_PREVIEW_TEMPLATE_URL !== undefined) {
    try {
      if (typeof config.SOCIAL_PREVIEW_TEMPLATE_URL !== 'string') throw new Error();
      const template = new URL(config.SOCIAL_PREVIEW_TEMPLATE_URL);
      if (!['http:', 'https:'].includes(template.protocol) || template.username || template.password || template.search || template.hash) throw new Error();
    } catch { errors.push('SOCIAL_PREVIEW_TEMPLATE_URL must be an HTTP(S) URL without credentials, query or fragment'); }
  }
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
  for (const key of ['MAIL_REPLY_TO', 'SUPPORT_EMAIL']) {
    const value = input[key];
    if (value === undefined || (typeof value === 'string' && !value.trim() && !/[\r\n\0]/.test(value))) {
      config[key] = undefined;
    } else if (typeof value !== 'string' || /[\r\n\0]/.test(value) || !isEmail(value.trim())) {
      errors.push(`${key} must be an email address`);
    } else {
      config[key] = value.trim();
    }
  }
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
  const aiEnabled = input.AI_PRICING_ENABLED ?? AI_PRICING_DEFAULTS.enabled;
  if (aiEnabled !== true && aiEnabled !== false && aiEnabled !== 'true' && aiEnabled !== 'false') errors.push('AI_PRICING_ENABLED must be true or false');
  config.AI_PRICING_ENABLED = aiEnabled === true || aiEnabled === 'true';
  config.AI_PRICING_PROVIDER = input.AI_PRICING_PROVIDER ?? AI_PRICING_DEFAULTS.provider;
  integer('AI_PRICING_TIMEOUT_MS', AI_PRICING_DEFAULTS.timeoutMs, 100, 30000);
  config.OPENROUTER_MODEL = input.OPENROUTER_MODEL ?? AI_PRICING_DEFAULTS.model;
  config.OPENROUTER_BASE_URL = input.OPENROUTER_BASE_URL ?? AI_PRICING_DEFAULTS.baseUrl;
  try {
    const provider = new URL(String(config.OPENROUTER_BASE_URL));
    if (!['http:', 'https:'].includes(provider.protocol) || provider.username || provider.password || provider.search || provider.hash) throw new Error();
    if (config.NODE_ENV === 'production' && provider.protocol !== 'https:') throw new Error();
  } catch { errors.push('OPENROUTER_BASE_URL must be an HTTP(S) URL without credentials (HTTPS in production)'); }
  config.OPENROUTER_RESPONSE_FORMAT = input.OPENROUTER_RESPONSE_FORMAT ?? AI_PRICING_DEFAULTS.responseFormat;
  const reasoningEnabled = input.OPENROUTER_REASONING_ENABLED ?? AI_PRICING_DEFAULTS.reasoningEnabled;
  if (reasoningEnabled !== true && reasoningEnabled !== false && reasoningEnabled !== 'true' && reasoningEnabled !== 'false') errors.push('OPENROUTER_REASONING_ENABLED must be true or false');
  config.OPENROUTER_REASONING_ENABLED = reasoningEnabled === true || reasoningEnabled === 'true';
  if (!['json_object', 'json_text'].includes(String(config.OPENROUTER_RESPONSE_FORMAT))) errors.push('OPENROUTER_RESPONSE_FORMAT must be json_object or json_text');
  // API keys are optional so baseline-only deployments and model outages never disable listing creation.
  const externalEnabled = input.EXTERNAL_MARKET_ENABLED ?? false;
  if (externalEnabled !== true && externalEnabled !== false && externalEnabled !== 'true' && externalEnabled !== 'false') errors.push('EXTERNAL_MARKET_ENABLED must be true or false');
  config.EXTERNAL_MARKET_ENABLED = externalEnabled === true || externalEnabled === 'true';
  config.EXTERNAL_MARKET_PROVIDER = input.EXTERNAL_MARKET_PROVIDER || EXTERNAL_MARKET_DEFAULTS.provider;
  if (!EXTERNAL_MARKET_PROVIDERS.some(provider => provider === config.EXTERNAL_MARKET_PROVIDER)) errors.push('EXTERNAL_MARKET_PROVIDER must be openrouter_web_search, http_json or tavily');
  if (input.TAVILY_API_KEY !== undefined && typeof input.TAVILY_API_KEY !== 'string') errors.push('TAVILY_API_KEY must be a string');
  if (input.OPENROUTER_SEARCH_MODEL !== undefined && typeof input.OPENROUTER_SEARCH_MODEL !== 'string') errors.push('OPENROUTER_SEARCH_MODEL must be a string');
  const externalBaseUrl = input.EXTERNAL_MARKET_BASE_URL ?? '';
  config.EXTERNAL_MARKET_BASE_URL = externalBaseUrl;
  integer('EXTERNAL_MARKET_TIMEOUT_MS', EXTERNAL_MARKET_DEFAULTS.timeoutMs, 100, 20000);
  integer('MARKET_SEARCH_TIMEOUT_MS', Number(config.EXTERNAL_MARKET_TIMEOUT_MS), 100, 20000);
  config.MARKET_SEARCH_ENGINE = input.MARKET_SEARCH_ENGINE ?? 'exa';
  if (!MARKET_SEARCH_ENGINES.some(engine => engine === config.MARKET_SEARCH_ENGINE)) errors.push('MARKET_SEARCH_ENGINE must be exa, parallel, perplexity or firecrawl');
  integer('AI_PRICING_MIN_INTERNAL_COMPARABLES', EXTERNAL_MARKET_DEFAULTS.minInternalComparables, 1, 200);
  integer('EXTERNAL_MARKET_CACHE_TTL_MINUTES', EXTERNAL_MARKET_DEFAULTS.cacheTtlMinutes, 1, 525600);
  integer('EXTERNAL_MARKET_SINGLE_CACHE_TTL_MINUTES', 360, 1, 525600);
  integer('EXTERNAL_MARKET_NEGATIVE_CACHE_TTL_MINUTES', 5, 1, 525600);
  for (const [key, fallback] of [['MARKET_SEARCH_DEBUG', false], ['MARKET_SOURCE_VERIFICATION_ENABLED', true]] as const) {
    const value = input[key] ?? fallback;
    if (value !== true && value !== false && value !== 'true' && value !== 'false') errors.push(`${key} must be true or false`);
    config[key] = value === true || value === 'true';
  }
  integer('EXTERNAL_MARKET_MAX_RESULTS', EXTERNAL_MARKET_DEFAULTS.maxResults, 1, PRICING_POLICY.externalMaxResults);
  if (config.EXTERNAL_MARKET_ENABLED && config.EXTERNAL_MARKET_PROVIDER === 'http_json' && !externalBaseUrl) errors.push('EXTERNAL_MARKET_BASE_URL is required for http_json');
  if (config.EXTERNAL_MARKET_ENABLED && config.EXTERNAL_MARKET_PROVIDER === 'openrouter_web_search' && Number(config.EXTERNAL_MARKET_MAX_RESULTS) > 8) errors.push('EXTERNAL_MARKET_MAX_RESULTS must be <=8 for openrouter_web_search');
  if (typeof externalBaseUrl !== 'string') errors.push('EXTERNAL_MARKET_BASE_URL must be a string');
  else if (externalBaseUrl) {
    try {
      const externalUrl = new URL(externalBaseUrl);
      if (!['http:', 'https:'].includes(externalUrl.protocol) || externalUrl.username || externalUrl.password || externalUrl.search || externalUrl.hash) throw new Error();
      if (config.NODE_ENV === 'production' && externalUrl.protocol !== 'https:') throw new Error();
    } catch { errors.push('EXTERNAL_MARKET_BASE_URL must be an HTTP(S) URL without credentials (HTTPS in production)'); }
  }
  if (errors.length) throw new Error(`Invalid MamiHub configuration: ${errors.join('; ')}`);
  return config;
}
