import type { ProductCondition } from './product';
import type { UsageDuration } from './listingMetadata';
export interface MarketSources { internalCount: number; externalCount: number }
export interface PricingSourceMetadata {
  productIdentity?: { name: string; brand: string | null; model: string | null };
  referenceProducts?: Array<{ title: string; price: number; condition: ProductCondition | 'UNKNOWN'; sourceUrl: string }>;
  matchedProducts?: Array<{ title: string; price: number | null; condition: ProductCondition | 'UNKNOWN'; sourceUrl: string }>;
  marketSearchAttempted?: boolean;
  marketSearchSuccess?: boolean;
  marketSearchFailureReason?: 'UNAUTHORIZED' | 'INSUFFICIENT_CREDITS' | 'RATE_LIMITED' | 'UPSTREAM_UNAVAILABLE' | 'REQUEST_REJECTED' | 'INVALID_RESPONSE' | 'TRUNCATED_RESPONSE' | 'SEARCH_NOT_EXECUTED' | 'TIMEOUT' | 'NETWORK_ERROR' | 'UNCONFIGURED';
  pricingMethod?: 'INTERNAL_MARKET' | 'EXTERNAL_MARKET' | 'MIXED_MARKET' | 'RULE_FALLBACK';
}
export type PricingReasonCode = 'SOURCE_COUNTS' | 'RETAIL_ADJUSTED' | 'UNKNOWN_CONDITION' | 'CONDITION_USAGE' | 'DECLARED_DEFECTS' | 'SPARSE_INTERNAL' | 'PRICE_SPREAD' | 'STALE_REFERENCES' | 'ORIGINAL_PRICE_ESTIMATE';

export interface PricingInput {
  listingType: 'SALE'; name: string; categoryId: string; condition: ProductCondition;
  sellerPrice: number; originalPrice?: number; brand?: string | null; model?: string | null;
  usageDuration?: UsageDuration | null; hasDefects?: boolean | null; defectDescription?: string | null;
}
export interface AvailablePricingSuggestion extends PricingSourceMetadata {
  status: 'AVAILABLE'; recommendedPrice: number; minPrice: number; maxPrice: number;
  sellerPrice: number; priceAssessment: 'LOW' | 'FAIR' | 'HIGH'; confidence: 'LOW' | 'MEDIUM' | 'HIGH';
  similarListingCount: number; reasons: string[]; source: 'AI' | 'BASELINE'; marketSources?: MarketSources;
  reasonCodes?: PricingReasonCode[]; summary?: string; aiSummary?: string; warnings?: string[]; differencePercent?: number; confidenceScore?: number;
  priceStatus?: 'BELOW_REFERENCE' | 'NEAR_REFERENCE' | 'ABOVE_REFERENCE';
  marketDetails?: { newCount: number; usedCount: number; unknownCount: number; independentSources: number };
}
export interface InsufficientPricingSuggestion extends PricingSourceMetadata {
  status: 'INSUFFICIENT_DATA'; sellerPrice: number; confidence: 'LOW';
  similarListingCount: number; reasons: string[]; source: 'BASELINE'; marketSources?: MarketSources;
}
export type PricingSuggestion = AvailablePricingSuggestion | InsufficientPricingSuggestion;
export type PricingStage = 'MARKET_SEARCH' | 'ANALYSIS';
