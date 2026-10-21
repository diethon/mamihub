import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ExternalMarketProvider } from './pricing.types.js';
import type { ExternalPriceReference, ExternalMarketSearchResult, MarketSearchQuery } from './pricing.types.js';
import { normalizeMatchedProducts } from './matched-market-products.js';
import { externalMarketConfig } from './external-market.config.js';
import { buildWebMarketQuery, isRecord, referencesFromSearchAnnotations } from './openrouter-web-search.validation.js';
import { OpenRouterRequestError, openRouterHttpError } from './openrouter-error.js';
import type { SearchCandidateDiagnostic } from './openrouter-web-search.validation.js';
import { canVerifyOfficialRetail, verifyOfficialRetail, RETAIL_VERIFICATION_POLICY } from './official-retail-verification.js';
import { normalizeExternalReferences } from './external-market.validation.js';

/** Direct search API: no LLM search call or generated answer participates in prices. */
@Injectable()
export class TavilyMarketProvider extends ExternalMarketProvider {
  private readonly logger = new Logger(TavilyMarketProvider.name);
  constructor(private readonly config: ConfigService) { super(); }

  async findComparableProducts(query: MarketSearchQuery): Promise<ExternalPriceReference[]> {
    return (await this.searchProducts(query)).references;
  }
  async searchProducts(query: MarketSearchQuery): Promise<ExternalMarketSearchResult> {
    const settings = externalMarketConfig(this.config);
    if (!settings.enabled) return { references: [], matchedProducts: [] };
    const apiKey = this.config.get<string>('TAVILY_API_KEY', '').trim();
    if (!apiKey) throw new OpenRouterRequestError('Tavily search key is not configured', 'UNCONFIGURED');
    const started = Date.now();
    // Fixed endpoint, one basic request (1 credit), no automatic paid-provider fallback.
    const response = await fetch('https://api.tavily.com/search', {
      method: 'POST', redirect: 'error', signal: AbortSignal.timeout(settings.timeoutMs),
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ query: buildWebMarketQuery(query), topic: 'general', search_depth: 'basic',
        auto_parameters: false, max_results: settings.maxResults,
        country: 'vietnam', language: 'vi', exclude_domains: ['youtube.com', 'facebook.com', 'tiktok.com'],
        include_answer: false, include_raw_content: false, include_images: false }),
    });
    // Never expose upstream bodies (which may echo credentials/request information).
    if (response.status === 432 || response.status === 433) throw new OpenRouterRequestError('Search credits unavailable', 'INSUFFICIENT_CREDITS', response.status);
    if (!response.ok) throw openRouterHttpError('Tavily search', response.status);
    const body: unknown = await response.json();
    if (!isRecord(body) || !Array.isArray(body.results)) throw new OpenRouterRequestError('Invalid search response', 'INVALID_RESPONSE');
    const annotations = body.results.slice(0, settings.maxResults).flatMap((result: unknown) => {
      if (!isRecord(result) || typeof result.title !== 'string' || typeof result.url !== 'string' || typeof result.content !== 'string') return [];
      return [{ type: 'url_citation', url_citation: { title: result.title, url: result.url, content: result.content } }];
    });
    // Shared deterministic VND extraction, model/accessory/condition checks and deduplication.
    // Unknown condition remains UNKNOWN; no assumptions from search rank or merchant name.
    const diagnostics: SearchCandidateDiagnostic[] = [];
    const parsed = referencesFromSearchAnnotations(annotations, query, settings.maxResults, item => diagnostics.push(item));
    // Reuse the existing approved manufacturer-page verification, never fetch arbitrary result URLs.
    if (settings.verifySources) {
      let pages = 0;
      for (const candidate of diagnostics) {
        const remaining = settings.timeoutMs - (Date.now() - started);
        const sourceUrl = annotations[candidate.rank - 1]?.url_citation.url;
        if (remaining <= 0 || pages >= RETAIL_VERIFICATION_POLICY.maxPages) break;
        if (!candidate.productMatched || !sourceUrl || !['NO_PRICE', 'AMBIGUOUS_PRICE'].includes(candidate.rejectionReason ?? '') || !canVerifyOfficialRetail(sourceUrl, query)) continue;
        pages++;
        const verified = await verifyOfficialRetail(sourceUrl, query, Math.min(remaining, RETAIL_VERIFICATION_POLICY.timeoutMs));
        if (verified.reference) parsed.references = normalizeExternalReferences([...parsed.references, verified.reference], query);
      }
    }
    const matchedProducts = normalizeMatchedProducts(diagnostics.filter(item => item.productMatched).map(item => {
      const sourceUrl = annotations[item.rank - 1]?.url_citation.url;
      const priceReference = parsed.references.find(reference => reference.sourceUrl === sourceUrl);
      return { title: item.productTitle, sourceUrl, price: priceReference?.price ?? null, condition: priceReference?.condition ?? item.condition ?? 'UNKNOWN' };
    }), query);
    this.logger.log({ event: 'direct_market_search', provider: 'tavily', received: body.results.length,
      matchedProductCount: matchedProducts.length, priceReferenceCount: parsed.references.length, rejections: parsed.rejected });
    return { references: parsed.references.slice(0, settings.maxResults), matchedProducts };
  }
}
