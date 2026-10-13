import type {
  ExternalPriceReference,
  MarketSearchQuery,
} from './pricing.types.js';
import {
  buildMarketSearchQuery,
  externalReferenceMatches,
  isAccessoryReference,
  isAccessoryProduct,
  isComboReference,
  marketWheelVariant,
  referenceMatchingFactor,
  normalizeExternalReferences,
} from './external-market.validation.js';
import { analyzeVndSearchPrice, type PriceAnalysis } from './vnd-price.js';
import {
  safeMarketExcerpt,
  safeMarketSourceUrl,
} from './market-search-diagnostics.js';
import { normalizePricingText } from './pricing.policy.js';

export const WEB_SEARCH_POLICY = {
  maxUses: 1,
  maxCharacters: 1500,
  maxTokens: 800,
  temperature: 0.1,
  engine: 'exa',
  mode: 'fast',
} as const;
export function buildWebMarketQuery(query: MarketSearchQuery): string {
  const normalized = buildMarketSearchQuery(
    { name: query.title, brand: query.brand, model: query.model },
    query.category,
  );
  const clean = (text: string) =>
    text
      .replace(
        /đa năng|chính hãng|cao cấp|siêu rẻ|giá rẻ|hàn quốc|\d+\s*chế độ/gu,
        ' ',
      )
      .replace(/cho bé|trẻ em|cho mẹ|cho trẻ/gu, ' ')
      .replace(/[^\p{L}\p{N} .-]/gu, ' ')
      .trim();
  const identityText = (text: string) =>
    normalizePricingText(text.replace(/[^\p{L}\p{N} .-]/gu, ' '));
  if (!normalized.brand)
    return normalizePricingText(`${clean(normalized.query)} giá Việt Nam`);
  const identity = identityText(
    normalized.model && !normalized.brand.endsWith(` ${normalized.model}`)
      ? `${normalized.brand} ${normalized.model}`
      : normalized.brand,
  );
  const title = identityText(normalized.title);
  const brandOffset = title.indexOf(identityText(normalized.brand));
  const rawSuffix = title.includes(identity)
    ? clean(title.slice(title.indexOf(identity) + identity.length))
    : '';
  const wheels = marketWheelVariant(normalized.title);
  const wheelText =
    wheels === 'WITHOUT_WHEELS'
      ? 'không bánh xe'
      : wheels === 'WITH_WHEELS'
        ? 'có bánh xe'
        : '';
  const suffix = wheelText
    ? rawSuffix
        .replace(
          /không(?:\s+có)?\s+bánh\s+xe|có\s+bánh\s+xe|without wheels|with wheels/gu,
          ' ',
        )
        .trim()
    : rawSuffix;
  const productType =
    brandOffset > 0
      ? clean(title.slice(0, brandOffset))
      : suffix
        ? ''
        : clean(normalized.category);
  return normalizePricingText(
    `${identity} ${suffix} ${productType && suffix.includes(productType) ? '' : productType} ${wheelText} giá Việt Nam`,
  );
}
export function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === 'object' && !Array.isArray(value);
}
export type SearchRejection =
  | 'INVALID_SNIPPET'
  | 'NO_PRICE'
  | 'AMBIGUOUS_PRICE'
  | 'UNSUPPORTED_CURRENCY'
  | 'WRONG_MODEL'
  | 'WRONG_PRODUCT'
  | 'ACCESSORY'
  | 'COMBO'
  | 'DUPLICATE'
  | 'OUTLIER';
export { extractVndSearchPrice } from './vnd-price.js';
export interface SearchCandidateDiagnostic {
  rank: number;
  sourceUrl?: string;
  title?: string;
  productTitle?: string;
  snippet?: string;
  detectedCurrency?: PriceAnalysis['detectedCurrency'];
  priceCandidates?: PriceAnalysis['candidates'];
  productMatched?: boolean;
  matchingFactor?: number;
  matchingBasis?: 'TITLE' | 'SOURCE_HEADING_AND_URL';
  condition?: ExternalPriceReference['condition'];
  classification?: 'NEW' | 'USED' | 'UNKNOWN';
  verification?: {
    detail: string;
    price?: number;
    originalPrice?: number;
    currency?: 'VND';
  };
  rejectionReason?: SearchRejection;
  detail: string;
}
export function sourceProductTitle(
  title: string,
  content: string,
  url: string,
  query: MarketSearchQuery,
): { title: string; basis: 'TITLE' | 'SOURCE_HEADING_AND_URL' } {
  if (externalReferenceMatches({ title }, query))
    return { title, basis: 'TITLE' };
  // SEO metadata can omit the model. Only a source H1 corroborated by the product URL can repair it.
  const heading = /^\s*#\s+(.+?)(?=\r?\n|\s\.{3}\s|\s\[\.{3}\]|$)/u
    .exec(content)?.[1]
    ?.trim();
  try {
    const path = decodeURIComponent(new URL(url).pathname).replace(
      /[-/]/gu,
      ' ',
    );
    if (
      heading &&
      heading.length <= 200 &&
      query.brand &&
      query.model &&
      externalReferenceMatches({ title: heading }, query) &&
      externalReferenceMatches({ title: path }, query) &&
      externalReferenceMatches({ title: `${title} ${heading}` }, query)
    )
      return { title: heading, basis: 'SOURCE_HEADING_AND_URL' };
  } catch {
    /* An invalid URL never supplies product identity. */
  }
  return { title, basis: 'TITLE' };
}
export function sourceCondition(
  text: string,
): ExternalPriceReference['condition'] {
  const description = normalizePricingText(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd');
  const used =
    /\b(?:second[ -]hand|used|preowned|pre-owned|da qua su dung|da su dung|thanh ly|minh pass)\b|\b(?:hang|ghe an|san pham|noi cui|noi|cui|xe day|may hut sua) cu\b/u.test(
      description,
    );
  const fresh =
    /\b(?:brand new|new product|moi nguyen tem|hang moi|san pham moi|chua su dung|moi 100)\b/u.test(
      description,
    );
  const likeNew = /\b(?:like new|nhu moi|gan nhu moi)\b/u.test(description);
  const good = /\b(?:good condition|tinh trang tot|con tot)\b/u.test(
    description,
  );
  const worn =
    /\b(?:fair condition|heavily used|da dung nhieu|hao mon nhieu)\b/u.test(
      description,
    );
  if (likeNew && !fresh && !good && !worn) return 'LIKE_NEW';
  if (good && !fresh && !likeNew && !worn) return 'GOOD';
  if (worn && !fresh && !likeNew && !good) return 'USED';
  if (used && !fresh) return 'USED';
  if (fresh && !used && !likeNew && !good && !worn) return 'NEW';
  return 'UNKNOWN';
}
export function referencesFromSearchAnnotations(
  annotations: unknown[],
  query: MarketSearchQuery,
  limit: number,
  onCandidate?: (diagnostic: SearchCandidateDiagnostic) => void,
) {
  const references: ExternalPriceReference[] = [];
  let extractionLatencyMs = 0;
  let validationLatencyMs = 0;
  const rejected: Partial<Record<SearchRejection, number>> = {};
  let validationStarted = 0;
  const finishValidation = () => {
    if (validationStarted)
      validationLatencyMs += Date.now() - validationStarted;
    validationStarted = 0;
  };
  let diagnostic: SearchCandidateDiagnostic = {
    rank: 0,
    detail: 'INVALID_SOURCE_ANNOTATION',
  };
  const reject = (reason: SearchRejection, detail: string = reason) => {
    finishValidation();
    rejected[reason] = (rejected[reason] ?? 0) + 1;
    onCandidate?.({ ...diagnostic, rejectionReason: reason, detail });
  };
  const candidates = annotations.slice(0, limit);
  for (const [rank, annotation] of candidates.entries()) {
    diagnostic = { rank: rank + 1, detail: 'INVALID_SOURCE_ANNOTATION' };
    validationStarted = Date.now();
    if (
      !isRecord(annotation) ||
      annotation.type !== 'url_citation' ||
      !isRecord(annotation.url_citation)
    ) {
      reject('INVALID_SNIPPET');
      continue;
    }
    const citation = annotation.url_citation;
    if (typeof citation.title === 'string')
      diagnostic.title = safeMarketExcerpt(citation.title, 200);
    if (typeof citation.url === 'string')
      diagnostic.sourceUrl = safeMarketSourceUrl(citation.url);
    if (
      typeof citation.title !== 'string' ||
      typeof citation.url !== 'string' ||
      typeof citation.content !== 'string' ||
      citation.content.length > 100000
    ) {
      reject('INVALID_SNIPPET', 'MISSING_OR_UNSUPPORTED_SOURCE_FIELDS');
      continue;
    }
    const identity = sourceProductTitle(
      citation.title,
      citation.content,
      citation.url,
      query,
    );
    const condition = sourceCondition(`${identity.title} ${citation.content}`);
    const matched = externalReferenceMatches({ title: identity.title }, query);
    diagnostic = {
      ...diagnostic,
      productTitle: safeMarketExcerpt(identity.title, 200),
      matchingBasis: identity.basis,
      productMatched: matched,
      matchingFactor: matched
        ? referenceMatchingFactor({ title: identity.title }, query)
        : undefined,
      condition,
      classification:
        condition === 'NEW'
          ? 'NEW'
          : condition === 'UNKNOWN'
            ? 'UNKNOWN'
            : 'USED',
      snippet: safeMarketExcerpt(citation.content),
    };
    finishValidation();
    const extractionStarted = Date.now();
    const analysis = analyzeVndSearchPrice(citation.content, {
      productIsAccessory:
        isAccessoryProduct(query.title) && isAccessoryProduct(identity.title),
    });
    extractionLatencyMs += Date.now() - extractionStarted;
    validationStarted = Date.now();
    diagnostic.detectedCurrency = analysis.detectedCurrency;
    diagnostic.priceCandidates = analysis.candidates.filter(
      (item) => safeMarketExcerpt(item.token) === item.token,
    );
    if (isAccessoryReference(citation.title, query)) {
      reject('ACCESSORY');
      continue;
    }
    if (isComboReference(citation.title, query)) {
      reject('COMBO');
      continue;
    }
    const amount = analysis.result;
    if ('rejection' in amount) {
      reject(amount.rejection, analysis.detail);
      continue;
    }
    let source: string;
    try {
      source = new URL(citation.url).hostname;
    } catch {
      reject('INVALID_SNIPPET');
      continue;
    }
    const raw: ExternalPriceReference = {
      title: identity.title,
      price: amount.price,
      currency: 'VND',
      source,
      sourceUrl: citation.url,
      capturedAt: new Date().toISOString(),
      condition,
    };
    if (!externalReferenceMatches(raw, query)) {
      reject(query.model ? 'WRONG_MODEL' : 'WRONG_PRODUCT');
      continue;
    }
    if (query.brand) raw.brand = query.brand;
    if (query.model) raw.model = query.model;
    const normalized = normalizeExternalReferences([raw], query)[0];
    if (!normalized) {
      reject('INVALID_SNIPPET');
      continue;
    }
    const deduped = normalizeExternalReferences(
      [...references, normalized],
      query,
    );
    if (deduped.length === references.length) {
      reject('DUPLICATE');
      continue;
    }
    references.push(normalized);
    onCandidate?.({ ...diagnostic, detail: 'ACCEPTED_SOURCE_PRICE' });
    finishValidation();
  }
  return {
    references,
    received: candidates.length,
    rejected,
    extractionLatencyMs,
    validationLatencyMs,
  };
}
