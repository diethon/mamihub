import { BadRequestException, Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../database/prisma.service.js';
import { AiPricingProvider } from './pricing.types.js';
import type { MarketReference, PricingAiContext, PricingSuggestion, PricingStage } from './pricing.types.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import { MarketReferenceService, marketStatistics } from './market-reference.service.js';
import { PricingBaselineService } from './pricing-baseline.service.js';
import { assessSuggestedPrice, pricingConfidence, confidenceScore, sellerPriceDifference, PRICING_POLICY } from './pricing.policy.js';
import { insufficientPricingReasons, pricingNarrative } from './pricing-explanation.js';
import { pricingConfig } from './pricing.config.js';
import { openRouterReady } from './openrouter-json.js';
import { normalizeProductIdentity } from './product-identity.js';
import { acceptedAiSummary, validateAiPricing } from './pricing-ai.validation.js';
import { OpenRouterRequestError, openRouterFailureMetadata } from './openrouter-error.js';
import { buildMarketSearchQuery, publicProductText } from './external-market.validation.js';
import { safeMarketSourceUrl } from './market-search-diagnostics.js';
import { isIP } from 'node:net';
import { adjustedComparablePrice } from './market-evidence.js';
import { normalizeMatchedProducts } from './matched-market-products.js';

@Injectable()
export class PricingSuggestionService {
  private readonly logger = new Logger(PricingSuggestionService.name);
  constructor(
    private readonly db: PrismaService, private readonly market: MarketReferenceService,
    private readonly baseline: PricingBaselineService,
    @Inject(AiPricingProvider) private readonly ai: AiPricingProvider, private readonly config: ConfigService,
  ) {}
  async suggest(input: PricingSuggestionDto, onStage?: (stage: PricingStage) => void): Promise<PricingSuggestion> {
    if (input.listingType !== 'SALE' || !input.name.trim()) throw new BadRequestException('Chỉ hỗ trợ gợi ý giá cho tin bán có tên sản phẩm hợp lệ.');
    if (input.hasDefects && (input.defectDescription?.trim().length ?? 0) < 3) throw new BadRequestException('Vui lòng mô tả khuyết điểm của sản phẩm.');
    const started = Date.now();
    const settings = pricingConfig(this.config);
    // Clean noisy seller titles ("THANH LÝ xe day ... cu") before matching and searching; declared brand+model need no cleanup.
    if (openRouterReady(this.config) && !(input.brand?.trim() && input.model?.trim())) input = await normalizeProductIdentity(this.config, input, Math.min(settings.timeoutMs, 6000));
    let aiPricingLatencyMs = 0;
    let aiAttempted = false;
    let aiFailure: ReturnType<typeof openRouterFailureMetadata> | undefined;
    const log = (source: 'AI' | 'BASELINE', count: number, success: boolean) => this.logger.log({
      pricingProvider: settings.provider, model: settings.model, latency: Date.now() - started, totalRequestLatencyMs: Date.now() - started, aiPricingLatencyMs,
      success, pricingStatus: success ? 'AVAILABLE' : 'INSUFFICIENT_DATA', aiAttempted, aiSuccess: aiAttempted ? source === 'AI' : null,
      fallbackUsed: source === 'BASELINE', similarListingCount: count, ...(aiFailure ? { aiFailureReason: aiFailure.failureReason, aiHttpStatus: aiFailure.httpStatus } : {}),
    });
    let category: { name: string } | null;
    try { category = await this.db.category.findFirst({ where: { id: input.categoryId, hidden: false }, select: { name: true } }); }
    catch {
      log('BASELINE', 0, false);
      return { status: 'INSUFFICIENT_DATA', source: 'BASELINE', confidence: 'LOW', sellerPrice: input.sellerPrice, similarListingCount: 0, marketSources: { internalCount: 0, externalCount: 0 }, reasons: ['Chưa thể đọc dữ liệu tham chiếu. Bạn vẫn có thể đăng sản phẩm với mức giá đã chọn.'] };
    }
    if (!category) throw new BadRequestException('Danh mục không hợp lệ hoặc đã bị ẩn.');
    let reference: MarketReference;
    try { reference = await this.market.references(input, category.name, onStage); }
    catch { reference = { ...marketStatistics([]), matchLevel: null }; }
    const baseline = this.baseline.calculate(input, reference);
    onStage?.('ANALYSIS');
    const count = reference.statistics.similarListingCount;
    const marketSources = { internalCount: reference.summary?.internal.statistics.similarListingCount ?? count, externalCount: reference.summary?.external.statistics.similarListingCount ?? 0 };
    const identity = buildMarketSearchQuery(input, category.name);
    const external = reference.summary?.external;
    // Identity matches are distinct from evidence usable for valuation. Unknown
    // condition prices can be shown for inspection, never used as new/used prices.
    const matchedProducts = normalizeMatchedProducts([
      ...(external?.references ?? []).map(item => ({ title: item.title, price: item.price, condition: item.condition ?? 'UNKNOWN', sourceUrl: item.sourceUrl })),
      ...(reference.matchedProducts ?? []),
    ], identity).slice(0, 3);
    const referenceProducts = marketSources.externalCount ? (external?.references ?? []).flatMap(item => {
      if (!item.sourceUrl || !item.condition || item.condition === 'UNKNOWN') return [];
      const adjusted = adjustedComparablePrice(input, { name: item.title, brand: item.brand ?? null, model: item.model ?? null,
        categoryId: input.categoryId, condition: item.condition, usageDuration: item.usageDuration ?? null, hasDefects: item.hasDefects ?? null, price: item.price });
      if (!external?.samples?.some(sample => sample.kind === (item.condition === 'NEW' ? 'NEW' : 'USED') && sample.price === adjusted)) return [];
      const sourceUrl = safeMarketSourceUrl(item.sourceUrl);
      if (!sourceUrl) return [];
      const url = new URL(sourceUrl);
      if (url.protocol !== 'https:' || isIP(url.hostname) || !url.hostname.includes('.') || /\.(?:local|localhost|internal)$/u.test(url.hostname)) return [];
      return [{ title: publicProductText(item.title), price: item.price, condition: item.condition, sourceUrl }];
    }).filter((item, index, items) => items.findIndex(candidate => candidate.sourceUrl === item.sourceUrl) === index).slice(0, 3) : [];
    const sourceMetadata = {
      productIdentity: { name: identity.title, brand: identity.brand, model: identity.model }, referenceProducts, matchedProducts,
      marketSearchAttempted: reference.marketSearchAttempted ?? false,
      marketSearchSuccess: reference.marketSearchSuccess ?? false,
      ...(reference.marketSearchFailureReason ? { marketSearchFailureReason: reference.marketSearchFailureReason } : {}),
      pricingMethod: marketSources.internalCount > 0 ? marketSources.externalCount > 0 ? 'MIXED_MARKET' as const : 'INTERNAL_MARKET' as const
        : marketSources.externalCount > 0 ? 'EXTERNAL_MARKET' as const : 'RULE_FALLBACK' as const,
    };
    if (!baseline) {
      log('BASELINE', count, false);
      return { ...sourceMetadata, status: 'INSUFFICIENT_DATA', source: 'BASELINE', confidence: 'LOW', sellerPrice: input.sellerPrice, similarListingCount: count, marketSources, reasons: insufficientPricingReasons(input, reference) };
    }
    const result = baseline;
    const confidence = pricingConfidence(input, reference);
    const differencePercent = sellerPriceDifference(input.sellerPrice, result);
    const priceAssessment = assessSuggestedPrice(input.sellerPrice, result, confidence, count);
    const narrative = pricingNarrative(input, reference, confidence, priceAssessment, differencePercent);
    let selectedReasons = narrative.candidates.slice(0, PRICING_POLICY.maxReasons);
    let source: 'AI' | 'BASELINE' = 'BASELINE';
    let aiSummary: string | undefined;
    if (settings.enabled && count >= 2) {
      aiAttempted = true;
      // Whitelist rather than forwarding request/entity objects. No images or private user fields.
      const context: PricingAiContext = {
        product: { name: input.name.trim(), category: category.name, brand: input.brand?.trim() || null, model: input.model?.trim() || null,
          condition: input.condition, usageDuration: input.usageDuration ?? null, originalPrice: input.originalPrice,
          sellerPrice: input.sellerPrice, hasDefects: input.hasDefects ?? null,
          defectDescription: input.hasDefects ? input.defectDescription?.trim() : null },
        market: { ...reference.statistics, internalComparableCount: marketSources.internalCount, externalComparableCount: marketSources.externalCount,
          internalMedian: reference.summary ? reference.summary.internal.statistics.medianPrice : reference.statistics.medianPrice,
          externalMedian: reference.summary?.external.statistics.medianPrice ?? null,
          newReferenceCount: reference.summary?.external.evidence?.newCount ?? 0,
          usedReferenceCount: reference.summary?.external.evidence?.usedCount ?? 0,
          externalRetailMedian: reference.summary?.external.retailMedian ?? null },
        baseline: { recommendedPrice: baseline.recommendedPrice, minPrice: baseline.minPrice, maxPrice: baseline.maxPrice },
        references: referenceProducts.map(item => ({ title: item.title, price: item.price, condition: item.condition, source: new URL(item.sourceUrl).hostname.replace(/^www\./u, '') })),
        explanation: { summary: narrative.summary, warnings: narrative.warnings, candidates: narrative.candidates, confidence },
      };
      const aiStarted = Date.now();
      let timer: ReturnType<typeof setTimeout> | undefined;
      try {
        const analysis = await Promise.race([
          this.ai.analyzePricing(context),
          new Promise<never>((_, reject) => { timer = setTimeout(() => reject(new OpenRouterRequestError('AI deadline', 'TIMEOUT')), settings.timeoutMs); }),
        ]);
        if (validateAiPricing(analysis, context)) {
          // The LLM may order approved Vietnamese facts; it never controls prices, range, confidence or warnings.
          selectedReasons = analysis.reasonCodes?.flatMap(code => narrative.candidates.filter(item => item.code === code)) ?? selectedReasons;
          aiSummary = acceptedAiSummary(analysis.summary, context);
          source = 'AI';
        } else aiFailure = { failureReason: 'INVALID_RESPONSE' };
      } catch (error) { aiFailure = openRouterFailureMetadata(error); }
      finally { aiPricingLatencyMs = Date.now() - aiStarted; if (timer) clearTimeout(timer); }
    }
    log(source, count, true);
    return { ...result, ...sourceMetadata, reasons: selectedReasons.map(item => item.text), reasonCodes: selectedReasons.map(item => item.code), summary: narrative.summary, ...(aiSummary ? { aiSummary } : {}),
      warnings: narrative.warnings, differencePercent, confidenceScore: confidenceScore(input, reference),
      priceStatus: priceAssessment === 'HIGH' ? 'ABOVE_REFERENCE' : priceAssessment === 'LOW' ? 'BELOW_REFERENCE' : 'NEAR_REFERENCE',
      marketDetails: { newCount: reference.summary?.external.evidence?.newCount ?? 0, usedCount: reference.summary?.external.evidence?.usedCount ?? 0,
        unknownCount: reference.summary?.external.evidence?.unknownCount ?? 0, independentSources: reference.evidence?.independentSources ?? 0 },
      status: 'AVAILABLE', source, sellerPrice: input.sellerPrice, priceAssessment, confidence, similarListingCount: count, marketSources };
  }
}
