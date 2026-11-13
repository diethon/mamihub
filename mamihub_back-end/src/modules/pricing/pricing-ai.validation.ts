import type { AiPricingResult, PricingAiContext } from './pricing.types.js';
import { PRICING_POLICY } from './pricing.policy.js';
import { amountsInText } from './market-listing-extraction.js';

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
/** Free text is shown only if every money amount in it is one the backend computed or a verified source stated. */
export function acceptedAiSummary(summary: unknown, context: PricingAiContext): string | undefined {
  if (typeof summary !== 'string' || summary.trim().length < 20 || summary.length > 400 || /%/u.test(summary)) return undefined;
  const allowed = [context.baseline.recommendedPrice, context.baseline.minPrice, context.baseline.maxPrice, context.product.sellerPrice, context.product.originalPrice,
    context.market.medianPrice, context.market.minPrice, context.market.maxPrice, ...(context.references ?? []).map(item => item.price)].filter((value): value is number => typeof value === 'number' && value > 0);
  // 1% tolerance covers rounded wording such as "1,85 triệu" for 1.846.000đ.
  const known = (amount: number) => allowed.some(value => Math.abs(value - amount) <= value * 0.01);
  return [...amountsInText(summary)].every(amount => amount < 1000 || known(amount)) ? summary.trim() : undefined;
}
