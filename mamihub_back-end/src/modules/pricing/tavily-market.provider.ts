import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ExternalMarketProvider } from './pricing.types.js';
import type { ExternalPriceReference, ExternalMarketSearchResult, MarketSearchQuery } from './pricing.types.js';
import { normalizeMatchedProducts } from './matched-market-products.js';
import { externalMarketConfig } from './external-market.config.js';
import { buildWebMarketQuery, isRecord, referencesFromSearchAnnotations } from './openrouter-web-search.validation.js';
import { OpenRouterRequestError, openRouterFailureMetadata, openRouterHttpError } from './openrouter-error.js';
import { extractListingsWithAi } from './market-listing-extraction.js';
import type { SearchHit } from './market-listing-extraction.js';
import { openRouterReady } from './openrouter-json.js';

import type { SearchCandidateDiagnostic } from './openrouter-web-search.validation.js';
import { canVerifyOfficialRetail, verifyOfficialRetail, RETAIL_VERIFICATION_POLICY } from './official-retail-verification.js';
import { normalizeExternalReferences } from './external-market.validation.js';

export const TAVILY_USED_DOMAINS = ['chotot.com', 'nhattao.com'];

/** Direct search API. Prices come only from result text; an optional model only locates and classifies them. */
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
    const search = async (kind: SearchHit['kind']) => {
      // Fixed endpoint, no automatic paid-provider fallback.
      const response = await fetch('https://api.tavily.com/search', {
        method: 'POST', redirect: 'error', signal: AbortSignal.timeout(Math.round(settings.timeoutMs / 2)),
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        // Measured on live classifieds: "cũ giá" + advanced snippets carry the most listing prices (2 credits); shops need only basic.
        body: JSON.stringify({ query: `${buildWebMarketQuery(query)} ${kind === 'USED' ? 'cũ giá' : 'giá bán'}`, topic: 'general', search_depth: kind === 'USED' ? 'advanced' : 'basic',
          auto_parameters: false, max_results: settings.maxResults, country: 'vietnam', language: 'vi',
          // Second-hand prices live on classifieds; new prices come from shops anywhere on the web.
          ...(kind === 'USED' ? { include_domains: TAVILY_USED_DOMAINS } : { exclude_domains: ['youtube.com', 'facebook.com', 'tiktok.com', 'reddit.com', 'tavily.com'] }),
          include_answer: false, include_raw_content: false, include_images: false }),
      });
      // Never expose upstream bodies (which may echo credentials/request information).
      if (response.status === 432 || response.status === 433) throw new OpenRouterRequestError('Search credits unavailable', 'INSUFFICIENT_CREDITS', response.status);
      if (!response.ok) throw openRouterHttpError('Tavily search', response.status);
      const body: unknown = await response.json();
      if (!isRecord(body) || !Array.isArray(body.results)) throw new OpenRouterRequestError('Invalid search response', 'INVALID_RESPONSE');
      return body.results.slice(0, settings.maxResults).flatMap((result: unknown): SearchHit[] =>
        isRecord(result) && typeof result.title === 'string' && typeof result.url === 'string' && typeof result.content === 'string' && /^https:\/\//u.test(result.url)
          ? [{ title: result.title, url: result.url, content: result.content, kind }] : []);
    };
    // Searches share half the budget so model extraction still fits; one failed direction keeps the other.
    const outcomes = await Promise.allSettled([search('USED'), search('NEW')]);
    if (outcomes.every(outcome => outcome.status === 'rejected')) throw (outcomes[0] as PromiseRejectedResult).reason;
    const hits = outcomes.flatMap(outcome => outcome.status === 'fulfilled' ? outcome.value : []);
    if (openRouterReady(this.config)) {
      try {
        // Leave time for the rule fallback before the caller's overall market-search deadline.
        const references = await extractListingsWithAi(this.config, query, hits, Math.max(1000, settings.timeoutMs - (Date.now() - started) - 1500));
        const matchedProducts = normalizeMatchedProducts(references.map(item => ({ title: item.title, sourceUrl: item.sourceUrl ?? '', price: item.price, condition: item.condition ?? 'UNKNOWN' })), query);
        this.logger.log({ event: 'direct_market_search', provider: 'tavily', extraction: 'ai', received: hits.length, priceReferenceCount: references.length });
        return { references, matchedProducts };
      } catch (error) {
        this.logger.warn({ event: 'market_extraction_fallback', reason: openRouterFailureMetadata(error).failureReason });
      }
    }
    const annotations = hits.map(hit => ({ type: 'url_citation', url_citation: { title: hit.title, url: hit.url, content: hit.content } }));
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
    this.logger.log({ event: 'direct_market_search', provider: 'tavily', received: hits.length,
      extraction: 'rules', matchedProductCount: matchedProducts.length, priceReferenceCount: parsed.references.length, rejections: parsed.rejected });
    return { references: parsed.references.slice(0, settings.maxResults), matchedProducts };
  }
}
