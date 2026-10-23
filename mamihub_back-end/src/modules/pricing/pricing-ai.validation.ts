import type { AiPricingResult, PricingAiContext } from './pricing.types.js';
import { PRICING_POLICY } from './pricing.policy.js';

export function isAiPricingResult(value: unknown): value is AiPricingResult {
  if (!value || typeof value !== 'object') return false;
  const data = value as Record<string, unknown>;
  const price = (key: string) => typeof data[key] === 'number' && Number.isSafeInteger(data[key]) && data[key] >= 0 && data[key] <= PRICING_POLICY.maxPrice;
  return price('recommendedPrice') && price('minPrice') && price('maxPrice') &&
    ['LOW', 'FAIR', 'HIGH'].includes(String(data.priceAssessment)) && Array.isArray(data.reasons) &&
    data.reasons.length > 0 && data.reasons.length <= PRICING_POLICY.maxReasons &&
    data.reasons.every(reason => typeof reason === 'string' && reason.trim().length > 0 && reason.length <= PRICING_POLICY.maxReasonLength);
}
export function validateAiPricing(value: unknown, context: PricingAiContext): value is AiPricingResult {
  if (!isAiPricingResult(value)) return false;
  if (!context.explanation || !Array.isArray(value.reasonCodes) || value.reasonCodes.length !== value.reasons.length || new Set(value.reasonCodes).size !== value.reasonCodes.length) return false;
  return value.recommendedPrice === context.baseline.recommendedPrice && value.minPrice === context.baseline.minPrice && value.maxPrice === context.baseline.maxPrice &&
    value.reasonCodes.every((code, index) => context.explanation?.candidates.some(candidate => candidate.code === code && candidate.text === value.reasons[index]));
}
