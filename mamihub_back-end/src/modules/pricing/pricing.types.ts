import type { ProductCondition, UsageDuration } from '../../generated/prisma/enums.js';
import type { PricingSuggestionDto } from './pricing.dto.js';
import type { OpenRouterFailureReason } from './openrouter-error.js';

export interface MarketSearchMetadata {
  marketSearchAttempted?: boolean;
  marketSearchSuccess?: boolean;
  marketSearchFailureReason?: OpenRouterFailureReason;
}
export interface PricingSourceMetadata extends MarketSearchMetadata {
  pricingMethod?: 'INTERNAL_MARKET' | 'EXTERNAL_MARKET' | 'MIXED_MARKET' | 'RULE_FALLBACK';
  productIdentity?: { name: string; brand: string | null; model: string | null };
  referenceProducts?: Array<{ title: string; price: number; condition: ReferenceCondition; sourceUrl: string }>;
  matchedProducts?: MatchedMarketProduct[];
}

export type MatchLevel = 'BRAND_MODEL' | 'BRAND_CATEGORY' | 'TITLE_CATEGORY' | 'CATEGORY_CONDITION';
export type PriceAssessment = 'LOW' | 'FAIR' | 'HIGH';
export type PricingConfidence = 'LOW' | 'MEDIUM' | 'HIGH';
export type PricingStage = 'MARKET_SEARCH' | 'ANALYSIS';
export type ReferenceCondition = ProductCondition | 'UNKNOWN';
export interface MatchedMarketProduct { title: string; price: number | null; condition: ReferenceCondition; sourceUrl: string }
export interface ExternalMarketSearchResult { references: ExternalPriceReference[]; matchedProducts: MatchedMarketProduct[] }
export type PricingReasonCode = 'SOURCE_COUNTS' | 'RETAIL_ADJUSTED' | 'UNKNOWN_CONDITION' | 'CONDITION_USAGE' | 'DECLARED_DEFECTS' | 'SPARSE_INTERNAL' | 'PRICE_SPREAD' | 'STALE_REFERENCES' | 'ORIGINAL_PRICE_ESTIMATE';
export interface WeightedComparable {
  price: number; quality: number; matchQuality: number; conditionQuality: number;
  knownCondition: boolean; recent: boolean; sourceKey?: string; kind: 'NEW' | 'USED' | 'UNKNOWN';
}
export interface MarketEvidence {
  matchQuality: number; conditionQuality: number; knownConditionRatio: number; recentRatio: number;
  independentSources: number; newCount: number; usedCount: number; unknownCount: number; averageQuality: number;
  sourceDisagreement?: number;
}
export interface ComparableListing {
  name: string; brand: string | null; model: string | null; categoryId: string;
  condition: ReferenceCondition; usageDuration: UsageDuration | null; hasDefects: boolean | null; price: number;
  capturedAt?: string; sourceKey?: string; matchingFactor?: number;
}
export interface MarketStatistics {
  similarListingCount: number; minPrice: number | null; maxPrice: number | null;
  medianPrice: number | null; averagePrice: number | null;
}
export interface MarketReference extends MarketSearchMetadata {
  matchedProducts?: MatchedMarketProduct[];
  statistics: MarketStatistics; matchLevel: MatchLevel | null; typicalFactor: number;
  summary?: MarketReferenceSummary;
  targetAdjusted?: boolean; samples?: WeightedComparable[]; evidence?: MarketEvidence;
  percentiles?: { p25: number; p75: number }; retailMedian?: number | null;
  conditionStatistics?: Record<'NEW' | 'USED' | 'UNKNOWN', MarketStatistics>;
}
export interface MarketSearchQuery {
  title: string; brand: string | null; model: string | null; category: string; query: string;
}
export interface ExternalPriceReference {
  title: string; price: number; originalPrice?: number; condition?: ReferenceCondition;
  usageDuration?: UsageDuration; hasDefects?: boolean; brand?: string; model?: string;
  currency: 'VND'; source: string; sourceUrl?: string; capturedAt: string;
  category?: string;
}
export interface ExternalReferenceSummary {
  statistics: MarketStatistics; typicalFactor: number; strongMatchCount: number;
  references: ExternalPriceReference[];
  targetAdjusted?: boolean; samples?: WeightedComparable[]; evidence?: MarketEvidence;
  percentiles?: { p25: number; p75: number }; retailMedian?: number | null;
  conditionStatistics?: Record<'NEW' | 'USED' | 'UNKNOWN', MarketStatistics>;
}
export interface MarketReferenceSummary {
  internal: Omit<MarketReference, 'summary'>;
  external: ExternalReferenceSummary;
  combined: MarketStatistics;
}
export interface MarketSources { internalCount: number; externalCount: number }
export interface PriceRange { recommendedPrice: number; minPrice: number; maxPrice: number }
export interface PricingBaseline extends PriceRange { reasons: string[] }
export interface PricingAiContext {
  product: Pick<PricingSuggestionDto, 'name' | 'brand' | 'model' | 'condition' | 'usageDuration' | 'originalPrice' | 'sellerPrice' | 'hasDefects' | 'defectDescription'> & { category: string };
  market: MarketStatistics & { internalComparableCount?: number; externalComparableCount?: number; internalMedian?: number | null; externalMedian?: number | null;
    newReferenceCount?: number; usedReferenceCount?: number; externalRetailMedian?: number | null };
  baseline: PriceRange;
  references?: Array<{ title: string; price: number; condition: ReferenceCondition; source: string }>;
  explanation?: { summary: string; warnings: string[]; candidates: Array<{ code: PricingReasonCode; text: string }>; confidence: PricingConfidence };
}
export interface AiPricingResult extends PriceRange { priceAssessment: PriceAssessment; reasons: string[]; reasonCodes?: PricingReasonCode[]; summary?: string }
export interface AvailablePricingSuggestion extends AiPricingResult, PricingSourceMetadata {
  status: 'AVAILABLE'; sellerPrice: number; confidence: PricingConfidence;
  similarListingCount: number; source: 'AI' | 'BASELINE'; marketSources?: MarketSources;
  summary?: string; aiSummary?: string; warnings?: string[]; differencePercent?: number; confidenceScore?: number;
  priceStatus?: 'BELOW_REFERENCE' | 'NEAR_REFERENCE' | 'ABOVE_REFERENCE';
  marketDetails?: { newCount: number; usedCount: number; unknownCount: number; independentSources: number };
}
export interface InsufficientPricingSuggestion extends PricingSourceMetadata {
  status: 'INSUFFICIENT_DATA'; sellerPrice: number; confidence: 'LOW';
  similarListingCount: number; source: 'BASELINE'; reasons: string[]; marketSources?: MarketSources;
}
export type PricingSuggestion = AvailablePricingSuggestion | InsufficientPricingSuggestion;

// Bind a different adapter here when introducing Modal or another provider.
export abstract class AiPricingProvider {
  abstract analyzePricing(context: PricingAiContext): Promise<AiPricingResult>;
}
export abstract class MarketProvider {
  abstract references(input: PricingSuggestionDto): Promise<MarketReference>;
}
export abstract class ExternalMarketProvider {
  searchProducts?(query: MarketSearchQuery): Promise<ExternalMarketSearchResult>;
  abstract findComparableProducts(query: MarketSearchQuery): Promise<ExternalPriceReference[]>;
}
