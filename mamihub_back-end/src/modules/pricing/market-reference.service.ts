import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { SimilarListingService } from './similar-listing.service.js';
import { ExternalMarketProvider, MarketProvider } from './pricing.types.js';
import type { MarketReference, ComparableListing, ExternalReferenceSummary, PricingStage, MarketSearchMetadata } from './pricing.types.js';
import { OpenRouterRequestError, openRouterFailureMetadata } from './openrouter-error.js';
import { buildWebMarketQuery } from './openrouter-web-search.validation.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import { externalMarketConfig } from './external-market.config.js';
import { buildMarketSearchQuery, normalizeExternalReferences, externalReferenceMatches, isAccessoryReference, isComboReference, referenceMatchingFactor } from './external-market.validation.js';
import { ExternalMarketCacheService, externalMarketCacheKey, marketCacheTtlMinutes } from './external-market-cache.service.js';
import { marketStatistics } from './market-statistics.js';
import { adjustAggregateReference, combinePreparedMarkets, prepareMarketReference, retainReferencePrices } from './market-evidence.js';
import { PRICING_POLICY } from './pricing.policy.js';
import { normalizeMatchedProducts } from './matched-market-products.js';

export { median, retainMarketPrices, marketStatistics } from './market-statistics.js';
@Injectable()
export class MamihubMarketProvider extends MarketProvider {
  constructor(private readonly similar: SimilarListingService) { super(); }
  async references(input: PricingSuggestionDto): Promise<MarketReference> {
    const matches = await this.similar.find(input);
    const query = buildMarketSearchQuery(input, '');
    const rows = matches.listings.filter(item => !isAccessoryReference(item.name, query) && !isComboReference(item.name, query) &&
      externalReferenceMatches({ title: item.name, brand: item.brand ?? undefined, model: item.model ?? undefined }, query));
    return prepareMarketReference(input, rows.map(item => ({ ...item, matchingFactor: referenceMatchingFactor({ title: item.name }, query) })), matches.matchLevel);
  }
}
@Injectable()
export class MarketReferenceService {
  private readonly logger = new Logger(MarketReferenceService.name);
  constructor(@Inject(MarketProvider) private readonly provider: MarketProvider,
    @Inject(ExternalMarketProvider) private readonly external: ExternalMarketProvider, private readonly config: ConfigService,
    private readonly cache: ExternalMarketCacheService) {}
  async references(input: PricingSuggestionDto, category = '', onStage?: (stage: PricingStage) => void): Promise<MarketReference> {
    // Internal outage must not prevent original-price baseline or optional external references.
    let internal: MarketReference;
    try { internal = await this.provider.references(input); }
    catch { internal = { ...marketStatistics([]), matchLevel: null }; }
    internal = adjustAggregateReference(input, internal);
    let external: ExternalReferenceSummary = { ...marketStatistics([]), strongMatchCount: 0, references: [] };
    const settings = externalMarketConfig(this.config);
    const search: MarketSearchMetadata = { marketSearchAttempted: false, marketSearchSuccess: false };
    let matchedProducts: NonNullable<MarketReference['matchedProducts']> = [];
    const weakInternalEvidence = internal.evidence && (internal.evidence.matchQuality < PRICING_POLICY.confidence.highMatch || internal.evidence.independentSources < 2);
    if (input.listingType === 'SALE' && settings.enabled && (input.refreshMarket === true || internal.statistics.similarListingCount < Math.min(5, settings.minInternalComparables) || weakInternalEvidence)) {
      const started = Date.now();
      let timer: ReturnType<typeof setTimeout> | undefined;
      let success = false;
      let cacheLatencyMs = 0;
      let searchLatencyMs = 0;
      let searchStarted = 0;
      let validationLatencyMs = 0;
      let cacheHit = false;
      let negativeCacheHit = false;
      let expired = false;
      let invalidCache = false;
      let storageAvailable = true;
      let cacheWriteSucceeded: boolean | undefined;
      let externalSearchTriggered = false;
      let outlierCount = 0;
      const query = buildMarketSearchQuery(input, category);
      // A separate namespace prevents old empty price-only searches from hiding identity matches.
      const cacheKey = externalMarketCacheKey(query, input.categoryId) + (this.external.searchProducts ? '|products:v1' : '');
      try {
        const cacheStarted = Date.now();
        const cached = input.refreshMarket === true
          ? { hit: false, expired: false, invalid: false, storageAvailable: true, results: [], matchedProducts: [] }
          : await this.cache.get(cacheKey, settings.provider, query);
        cacheLatencyMs += Date.now() - cacheStarted;
        cacheHit = cached.hit; expired = cached.expired; invalidCache = cached.invalid; storageAvailable = cached.storageAvailable;
        matchedProducts = normalizeMatchedProducts(cached.matchedProducts ?? [], query);
        negativeCacheHit = cached.hit && cached.results.length === 0 && matchedProducts.length === 0;
        let references = cached.results.slice(0, settings.maxResults);
        if (!cacheHit) {
          externalSearchTriggered = true;
          search.marketSearchAttempted = true;
          onStage?.('MARKET_SEARCH');
          searchStarted = Date.now();
          const results = await Promise.race([
            this.external.searchProducts ? this.external.searchProducts(query) : this.external.findComparableProducts(query).then(references => ({ references, matchedProducts: [] })),
            new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new OpenRouterRequestError('External deadline', 'TIMEOUT')), settings.timeoutMs); }),
          ]);
          searchLatencyMs = Date.now() - searchStarted;
          const validationStarted = Date.now();
          matchedProducts = normalizeMatchedProducts(results.matchedProducts, query).slice(0, settings.maxResults);
          const normalized = normalizeExternalReferences(results.references, query).slice(0, PRICING_POLICY.externalReferenceLimit);
          references = retainReferencePrices(normalized);
          outlierCount = normalized.length - references.length;
          if (timer) { clearTimeout(timer); timer = undefined; }
          validationLatencyMs = Date.now() - validationStarted;
          const saveStarted = Date.now();
          const saved = await this.cache.set(cacheKey, settings.provider, query, references, matchedProducts);
          cacheWriteSucceeded = saved;
          cacheLatencyMs += Date.now() - saveStarted;
          storageAvailable = storageAvailable && saved;
        }
        const comparables: ComparableListing[] = references.map(item => ({
          name: item.title, brand: item.brand ?? null, model: item.model ?? null, categoryId: input.categoryId,
          // Unknown condition is preserved and excluded from condition-specific estimates.
          condition: item.condition ?? 'UNKNOWN', usageDuration: item.usageDuration ?? null, hasDefects: item.hasDefects ?? null, price: item.price,
          capturedAt: item.capturedAt, sourceKey: `external:${item.sourceUrl ? new URL(item.sourceUrl).hostname : item.source.toLowerCase()}`,
          matchingFactor: referenceMatchingFactor(item, query),
        }));
        external = { ...prepareMarketReference(input, comparables, query.brand && query.model ? 'BRAND_MODEL' : 'TITLE_CATEGORY'), references,
          strongMatchCount: query.brand && query.model ? references.filter(item => item.condition != null && item.condition !== 'UNKNOWN').length : 0 };
        success = true;
        search.marketSearchSuccess = true; // Includes a valid cached search, even when it has no usable results.
      } catch (error) { if (searchStarted && !searchLatencyMs) searchLatencyMs = Date.now() - searchStarted; search.marketSearchFailureReason = openRouterFailureMetadata(error).failureReason; }
      finally { if (timer) clearTimeout(timer); }
      this.logger.log({ cacheKey, provider: settings.provider, cacheHit, negativeCacheHit, marketDataAvailable: external.statistics.similarListingCount > 0, cacheMiss: !cacheHit, expired, invalidCache, externalSearchTriggered,
        externalProvider: settings.provider, searchTriggered: externalSearchTriggered, searchLatencyMs, cacheLatencyMs, validationLatencyMs,
        searchEngine: settings.searchEngine, searchQuery: buildWebMarketQuery(query), timeoutMs: settings.timeoutMs, failureReason: search.marketSearchFailureReason,
        internalComparableCount: internal.statistics.similarListingCount, externalComparableCount: external.statistics.similarListingCount,
        newReferenceCount: external.evidence?.newCount ?? 0, usedReferenceCount: external.evidence?.usedCount ?? 0, unknownReferenceCount: external.evidence?.unknownCount ?? 0,
        outlierCount, rejectionReasons: outlierCount ? { OUTLIER: outlierCount } : {},
        refreshRequested: input.refreshMarket === true, matchedProductCount: matchedProducts.length, resultCount: external.references.length,
        ttlMinutes: cacheHit || cacheWriteSucceeded ? marketCacheTtlMinutes(settings, external.references) : null,
        cacheWriteAttempted: cacheWriteSucceeded !== undefined, cacheWriteSucceeded: cacheWriteSucceeded ?? null, storageAvailable,
        latency: Date.now() - started, success, fallbackUsed: internal.statistics.similarListingCount + external.statistics.similarListingCount === 0 });
    }
    const preferredKind = input.condition === 'NEW' ? 'NEW' : 'USED';
    const hasDirectMarket = internal.samples?.some(item => item.kind === preferredKind) || external.samples?.some(item => item.kind === preferredKind);
    if (hasDirectMarket) {
      // Prefer direct new/used comparables across both sources. Retain other statistics separately.
      if (internal.samples?.length && internal.samples.every(item => item.kind !== preferredKind)) {
        internal = { ...internal, statistics: marketStatistics([]).statistics, samples: [], percentiles: undefined };
      }
      if (external.samples?.length && external.samples.every(item => item.kind !== preferredKind)) {
        external = { ...external, statistics: marketStatistics([]).statistics, samples: [], percentiles: undefined };
      }
    }
    const summary = combineMarketReferences(internal, external);
    return { ...summary, ...search, matchedProducts, summary: { internal, external, combined: summary.statistics } };
  }
}

export const combineMarketReferences = combinePreparedMarkets;
