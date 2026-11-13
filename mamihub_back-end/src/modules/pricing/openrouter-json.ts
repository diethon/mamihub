import type { ConfigService } from '@nestjs/config';
import { AI_PRICING_DEFAULTS, pricingConfig } from './pricing.config.js';
import { OpenRouterRequestError, openRouterHttpError } from './openrouter-error.js';

/** True when an OpenRouter model may be called for pricing work. */
export function openRouterReady(config: ConfigService): boolean {
  const settings = pricingConfig(config);
  return settings.enabled && settings.provider === 'openrouter' && Boolean(settings.apiKey && settings.model);
}

/** One JSON chat completion. Never logs or returns upstream bodies (they may echo credentials or product text). */
export async function openRouterJson(config: ConfigService, system: string, user: unknown, options: { maxTokens?: number; timeoutMs?: number } = {}): Promise<unknown> {
  const settings = pricingConfig(config);
  if (!settings.apiKey || !settings.model) throw new OpenRouterRequestError('AI pricing unavailable', 'UNCONFIGURED');
  const response = await fetch(`${settings.baseUrl}/chat/completions`, {
    method: 'POST', signal: AbortSignal.timeout(options.timeoutMs ?? settings.timeoutMs),
    headers: { Authorization: `Bearer ${settings.apiKey}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model: settings.model, temperature: AI_PRICING_DEFAULTS.temperature, max_tokens: options.maxTokens ?? AI_PRICING_DEFAULTS.maxTokens,
      reasoning: { enabled: settings.reasoningEnabled, ...(settings.reasoningEnabled ? { effort: 'low' } : {}) },
      ...(settings.responseFormat === 'json_object' ? { response_format: { type: 'json_object' } } : {}),
      messages: [{ role: 'system', content: system }, { role: 'user', content: typeof user === 'string' ? user : JSON.stringify(user) }],
    }),
  });
  if (!response.ok) throw openRouterHttpError('AI pricing', response.status);
  const envelope: unknown = await response.json();
  if (!envelope || typeof envelope !== 'object' || !('choices' in envelope) || !Array.isArray(envelope.choices)) throw new OpenRouterRequestError('Invalid AI envelope', 'INVALID_RESPONSE');
  const choice: unknown = envelope.choices[0];
  if (choice && typeof choice === 'object' && 'finish_reason' in choice && choice.finish_reason === 'length') throw new OpenRouterRequestError('AI pricing response truncated', 'TRUNCATED_RESPONSE');
  if (!choice || typeof choice !== 'object' || !('message' in choice) || !choice.message || typeof choice.message !== 'object' || !('content' in choice.message) || typeof choice.message.content !== 'string') throw new OpenRouterRequestError('Invalid AI content', 'INVALID_RESPONSE');
  // Some models wrap JSON in a code fence even in json_object mode.
  const text = choice.message.content.trim().replace(/^```(?:json)?\s*|\s*```$/gu, '');
  try { return JSON.parse(text) as unknown; } catch { throw new OpenRouterRequestError('Invalid AI JSON', 'INVALID_RESPONSE'); }
}
