import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ExternalMarketProvider } from './pricing.types.js';
import type { ExternalPriceReference, MarketSearchQuery } from './pricing.types.js';
import { externalMarketConfig } from './external-market.config.js';
import { normalizeExternalReferences } from './external-market.validation.js';

@Injectable()
export class HttpExternalMarketProvider extends ExternalMarketProvider {
  constructor(private readonly config: ConfigService) { super(); }
  async findComparableProducts(query: MarketSearchQuery): Promise<ExternalPriceReference[]> {
    const settings = externalMarketConfig(this.config);
    if (!settings.enabled) return [];
    if (!settings.baseUrl || settings.provider !== 'http_json') throw new Error('External market provider unavailable');
    const response = await fetch(`${settings.baseUrl}/search`, {
      method: 'POST', signal: AbortSignal.timeout(settings.timeoutMs), redirect: 'error',
      headers: { 'Content-Type': 'application/json', ...(settings.apiKey ? { Authorization: `Bearer ${settings.apiKey}` } : {}) },
      body: JSON.stringify({ query: query.query, title: query.title, brand: query.brand, model: query.model, category: query.category, currency: 'VND', maxResults: settings.maxResults }),
    });
    if (!response.ok) throw new Error(`External market HTTP ${response.status}`);
    const body: unknown = await response.json();
    if (!body || typeof body !== 'object' || !('items' in body) || !Array.isArray(body.items)) throw new Error('Invalid external market response');
    return normalizeExternalReferences(body.items, query).slice(0, settings.maxResults);
  }
}
