import type { PricingStage, PricingSuggestion } from '../types/pricing';

function object(value: unknown): value is Record<string, unknown> { return !!value && typeof value === 'object' && !Array.isArray(value); }
function amount(value: unknown): value is number { return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0; }
function suggestion(value: unknown): value is PricingSuggestion {
  if (!object(value) || !amount(value.sellerPrice) || !amount(value.similarListingCount) || !Array.isArray(value.reasons) || !value.reasons.every(reason => typeof reason === 'string') ||
    !['AI', 'BASELINE'].includes(String(value.source)) || !['LOW', 'MEDIUM', 'HIGH'].includes(String(value.confidence))) return false;
  if (value.marketSources !== undefined && (!object(value.marketSources) || !amount(value.marketSources.internalCount) || !amount(value.marketSources.externalCount))) return false;
  if (['marketSearchAttempted', 'marketSearchSuccess'].some(key => value[key] !== undefined && typeof value[key] !== 'boolean')) return false;
  if (value.marketSearchFailureReason !== undefined && !['UNAUTHORIZED', 'INSUFFICIENT_CREDITS', 'RATE_LIMITED', 'UPSTREAM_UNAVAILABLE', 'REQUEST_REJECTED', 'INVALID_RESPONSE', 'TRUNCATED_RESPONSE', 'SEARCH_NOT_EXECUTED', 'TIMEOUT', 'NETWORK_ERROR', 'UNCONFIGURED'].includes(String(value.marketSearchFailureReason))) return false;
  if (value.pricingMethod !== undefined && !['INTERNAL_MARKET', 'EXTERNAL_MARKET', 'MIXED_MARKET', 'RULE_FALLBACK'].includes(String(value.pricingMethod))) return false;
  if (value.reasonCodes !== undefined && (!Array.isArray(value.reasonCodes) || value.reasonCodes.length > 4 || !value.reasonCodes.every(code => typeof code === 'string'))) return false;
  const details = value.marketDetails;
  if (details !== undefined && (!object(details) || !['newCount', 'usedCount', 'unknownCount', 'independentSources'].every(key => amount(details[key])))) return false;
  if (value.status === 'INSUFFICIENT_DATA') return value.source === 'BASELINE' && value.confidence === 'LOW';
  return value.status === 'AVAILABLE' && amount(value.recommendedPrice) && amount(value.minPrice) && amount(value.maxPrice) &&
    value.minPrice <= value.recommendedPrice && value.recommendedPrice <= value.maxPrice && ['LOW', 'FAIR', 'HIGH'].includes(String(value.priceAssessment));
}
export async function readPricingResponse(response: Response, onStage?: (stage: PricingStage) => void): Promise<PricingSuggestion> {
  if (!response.headers.get('Content-Type')?.includes('application/x-ndjson')) {
    const result: unknown = await response.json();
    if (!suggestion(result)) throw new Error('Invalid pricing response');
    return result;
  }
  if (!response.body) throw new Error('Missing pricing stream');
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let result: PricingSuggestion | undefined;
  const processLine = (line: string) => {
    if (!line.trim()) return;
    const event: unknown = JSON.parse(line);
    if (!object(event)) throw new Error('Invalid pricing event');
    if (event.type === 'progress' && (event.stage === 'MARKET_SEARCH' || event.stage === 'ANALYSIS')) onStage?.(event.stage);
    else if (event.type === 'result' && suggestion(event.result)) result = event.result;
    else throw new Error('Pricing stream failed');
  };
  try {
    while (true) {
      const chunk = await reader.read();
      buffer += decoder.decode(chunk.value, { stream: !chunk.done });
      if (buffer.length > 65536) throw new Error('Pricing stream too large');
      let end: number;
      while ((end = buffer.indexOf('\n')) !== -1) { processLine(buffer.slice(0, end)); buffer = buffer.slice(end + 1); }
      if (chunk.done) break;
    }
    processLine(buffer);
    if (!result) throw new Error('Incomplete pricing stream');
    return result;
  } finally { await reader.cancel().catch(() => {}); reader.releaseLock(); }
}
