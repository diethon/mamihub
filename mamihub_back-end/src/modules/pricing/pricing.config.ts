import type { ConfigService } from '@nestjs/config';

// Defaults live in configuration, never in business services or adapters.
export const AI_PRICING_DEFAULTS = {
  enabled: true, provider: 'openrouter', timeoutMs: 10000,
  baseUrl: 'https://openrouter.ai/api/v1', model: 'google/gemma-4-26b-a4b-it:free',
  responseFormat: 'json_object', temperature: 0.2, maxTokens: 500, reasoningEnabled: false,
};
export function pricingConfig(config: ConfigService) {
  const enabled = config.get<string | boolean>('AI_PRICING_ENABLED', AI_PRICING_DEFAULTS.enabled);
  const timeout = Number(config.get('AI_PRICING_TIMEOUT_MS', AI_PRICING_DEFAULTS.timeoutMs));
  const reasoning = config.get<string | boolean>('OPENROUTER_REASONING_ENABLED', AI_PRICING_DEFAULTS.reasoningEnabled);
  return {
    enabled: enabled === true || enabled === 'true',
    provider: config.get<string>('AI_PRICING_PROVIDER', AI_PRICING_DEFAULTS.provider),
    timeoutMs: Number.isInteger(timeout) && timeout >= 100 && timeout <= 30000 ? timeout : AI_PRICING_DEFAULTS.timeoutMs,
    baseUrl: config.get<string>('OPENROUTER_BASE_URL', AI_PRICING_DEFAULTS.baseUrl).replace(/\/$/, ''),
    model: config.get<string>('OPENROUTER_MODEL', AI_PRICING_DEFAULTS.model),
    apiKey: config.get<string>('OPENROUTER_API_KEY', ''),
    responseFormat: config.get<string>('OPENROUTER_RESPONSE_FORMAT', AI_PRICING_DEFAULTS.responseFormat),
    reasoningEnabled: reasoning === true || reasoning === 'true',
  };
}
