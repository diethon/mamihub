import {
  ProductCondition,
  UsageDuration,
} from '../../generated/prisma/enums.js';
import type {
  ExternalPriceReference,
  MarketSearchQuery,
} from './pricing.types.js';
import { normalizePricingText, PRICING_POLICY } from './pricing.policy.js';
import {
  clothingSizes,
  productSpecifications,
} from './product-specifications.js';

const matchText = (text: string) =>
  normalizePricingText(text)
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd')
    .replace(/\b([a-z]{1,8})\s*[-‐‑‒–—_]\s*(\d{2,8})\b/gu, '$1$2')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
const stopWords = new Set([
  'cho',
  'be',
  'me',
  'san',
  'pham',
  'va',
  'cua',
  'thanh',
  'ly',
  'moi',
  'da',
  'dung',
  'tre',
  'em',
]);
const tokens = (text: string) => [
  ...new Set(
    matchText(text)
      .split(' ')
      .filter((token) => token.length > 1 && !stopWords.has(token)),
  ),
];
const contains = (text: string, value: string) =>
  ` ${matchText(text)} `.includes(` ${matchText(value)} `);
const compact = (text: string) => matchText(text).replace(/\s+/gu, '');
// Sellers write "Fatzbaby" for "Fatz Baby" and "Spin 360" for "i-Spin 360"; short words stay word-exact.
const looselyContains = (text: string, value: string) => {
  const key = compact(value);
  return contains(text, value) || (key.length >= 4 && compact(text).includes(key)) ||
    (/^[a-z]-/u.test(normalizePricingText(value)) && key.length >= 5 && compact(text).includes(key.slice(1)));
};

// Product/description vocabulary, never a brand/model whitelist. Without declared
// model metadata, distinctive words such as Dreamer must not match Serina just
// because both titles contain "ghế rung cho bé".
const descriptiveTokens = new Set(`ghe rung an dam noi cui ngu xe day truot may hut sua binh do dung cho be me tre em
  bo xep hinh go bong ao quan lien than nguc con bu ta vai choi chau tam coc trong silicone cotton nhua
  san pham hang chinh cao cap da nang sieu nhe mini size mau trang den hong xanh xam moi cu da qua su dung
  thanh ly tot con dep nguyen hop tem kem co khong banh phu kien day du full with without new used baby
  chair stroller pump bottle cot crib toy toys clothes electric portable feeding ml kg cm mm mah gb
  duoi thang nam tuoi tu den va cua nhien nhieu`.split(/\s+/u));

// Optional prose does not establish identity. Keep type/model words (and named
// lines such as Dreamer) so a shared code cannot turn a car into a stroller.
const optionalDescriptionTokens = new Set(`kem dieu khien tu xa co cho be me tre em va cua hang chinh cao cap moi cu
  da qua su dung thanh ly tot dep nguyen hop tem full with without new used baby`.split(/\s+/u));

function titleSkus(text: string): string[] {
  return [...normalizePricingText(text).matchAll(/\b([a-z]{1,8})([-‐‑‒–—_]|\s+)?(\d{2,8})\b/gu)]
    .filter(match => modelCodes(`${match[1]}${match[3]}`).length === 1 &&
      (match[2] && !match[2].trim() ? match[1].length <= 4 && !descriptiveTokens.has(match[1]) && !stopWords.has(match[1]) && !['size', 'loai', 'ma', 'bao', 'hanh', 'year'].includes(match[1]) : true))
    .map(match => `${match[1]}-${match[3]}`);
}

function distinctiveTitleTokens(query: MarketSearchQuery): string[] {
  const declared = new Set(tokens(`${query.brand ?? ''} ${query.model ?? ''} ${query.category}`));
  return tokens(query.title).filter(token => !descriptiveTokens.has(token) && !declared.has(token) &&
    !PRICING_POLICY.variantTerms.some(term => matchText(term) === token) &&
    !/^\d/u.test(token) && !modelCodes(token).length);
}
export function isAccessoryReference(
  title: string,
  query: MarketSearchQuery,
): boolean {
  const component = ['van', 'pheu', 'num ty', 'num ti', 'ong hut', 'day hut', 'dieu khien', 'bo dieu khien', 'pin', 'ac quy', 'bo sac', 'banh xe', 'dong co', 'khung xe', 'lop xe', 'de binh', 'de sac'].find(term =>
    matchText(title).startsWith(`${term} `));
  if (component && !matchText(query.title).startsWith(`${component} `)) return true;
  // "Bình sữa Hegen 240ml núm ti size M" is a bottle described by its teat, not a teat sold alone.
  const head = matchText(query.title).split(' ').slice(0, 2).join(' ');
  if (head.includes(' ') && matchText(title).startsWith(`${head} `) && !contains(title, 'thay the')) return false;
  // Accessory listings are only comparable when the product being sold is that accessory.
  return PRICING_POLICY.externalAccessoryTerms.some(
    (term) =>
      contains(title, term) &&
      !contains(query.title, term) &&
      !['with', 'kem', 'co', 'day du', 'full', 'bao gom'].some((prefix) =>
        contains(title, `${prefix} ${term}`),
      ),
  );
}
export function isComboReference(
  title: string,
  query: MarketSearchQuery,
): boolean {
  return PRICING_POLICY.comboTerms.some(
    (term) => contains(title, term) && !contains(query.title, term),
  );
}
export function modelCodes(text: string): string[] {
  return matchText(text)
    .split(' ')
    .filter(
      (token) =>
        /^(?=.*[a-z])(?=.*\d)[a-z\d]+$/.test(token) &&
        !/^\d+(ml|mb|gb|g|kg|mah|cm|mm|l|v|w|hz)$/.test(token),
    );
}
export function isAccessoryProduct(title: string): boolean {
  return isAccessoryReference(title, {
    title: '',
    brand: null,
    model: null,
    category: '',
    query: '',
  });
}
export function marketWheelVariant(
  text: string,
): 'WITH_WHEELS' | 'WITHOUT_WHEELS' | 'CONFLICT' | null {
  const normalized = matchText(text);
  const without = /\bkhong(?: co)? banh xe\b|\bwithout wheels\b/u.test(
    normalized,
  );
  const withWheels = /\bco banh xe\b|\bwith wheels\b/u.test(
    normalized.replace(/\bkhong(?: co)? banh xe\b|\bwithout wheels\b/gu, ''),
  );
  return without && withWheels
    ? 'CONFLICT'
    : without
      ? 'WITHOUT_WHEELS'
      : withWheels
        ? 'WITH_WHEELS'
        : null;
}
// A numeric code immediately following the declared model is product identity,
// not an arbitrary year/quantity/price elsewhere in the seller's description.
export function declaredModelNumbers(
  title: string,
  model: string | null | undefined,
): string[] {
  if (!model) return [];
  const text = ` ${matchText(title)} `;
  const identity = ` ${matchText(model)} `;
  const offset = text.indexOf(identity);
  if (offset < 0) return [];
  const [code, unit] = text
    .slice(offset + identity.length)
    .trim()
    .split(' ');
  return /^\d{3,6}$/.test(code ?? '') &&
    !/^(?:ml|gb|kg|mah|cm|mm|l|v|w|hz)$/.test(unit ?? '')
    ? [code]
    : [];
}

export function buildMarketSearchQuery(
  input: { name: string; brand?: string | null; model?: string | null },
  category: string,
): MarketSearchQuery {
  let brand =
    normalizePricingText(
      publicProductText(input.brand ?? '').replace(/[®™]/gu, ''),
    ) || null;
  let model =
    normalizePricingText(
      publicProductText(input.model ?? '').replace(/[®™]/gu, ''),
    ) || null;
  const title = normalizePricingText(publicProductText(input.name));
  // Declared metadata is authoritative. Do not infer a maker by matching a brand whitelist
  // or splitting an arbitrary multiword name. A duplicated brand is not a model.
  if (brand && model && matchText(brand) === matchText(model)) model = null;
  if (brand && model?.startsWith(`${brand} `))
    model = model.slice(brand.length).trim() || null;
  if (model && /^[a-z]{1,8}\s+\d{2,8}$/u.test(model)) model = model.replace(/\s+/gu, '-');
  // A literal SKU entered in both fields is one model, not a maker.
  // Repair only when that exact, unique code is corroborated by the title.
  const titleCodes = titleSkus(title);
  const codeKey = (value: string) => matchText(value).replace(/\s/gu, '');
  if (brand && new Set(titleCodes.map(matchText)).size === 1 && codeKey(brand) === codeKey(titleCodes[0]) &&
      (!model || codeKey(model) === codeKey(brand))) {
    model = titleCodes[0];
    brand = null;
  }
  // An unambiguous literal code needs no maker. Never invent a brand/model name.
  if ((!brand || contains(title, brand)) && !model) {
    const skus = titleCodes;
    const unique = [...new Set(skus.map((value) => matchText(value)))];
    if (unique.length === 1) model = skus[0];
  }
  const publicCategory = publicProductText(category);
  const identity = [brand, model].filter(
    (value): value is string => !!value && !contains(title, value),
  );
  const product = [...identity, title].join(' ').trim();
  return { title, brand, model, category: publicCategory, query: product };
}
export function publicProductText(value: string): string {
  return value
    .replace(/https?:\/\/\S+|[\w.+-]+@[\w.-]+\.[a-z]{2,}/giu, ' ')
    .replace(/(?<!\d)(?:\+?84|0)[\s.-]*(?:\d[\s.-]*){8,10}(?!\d)/gu, ' ')
    .replace(/[\r\n\t]+/g, ' ')
    .trim();
}
export function externalReferenceMatches(
  reference: Pick<ExternalPriceReference, 'title' | 'brand' | 'model'> & {
    category?: string;
  },
  query: MarketSearchQuery,
): boolean {
  if (isAccessoryReference(reference.title, query) || isComboReference(reference.title, query)) return false;
  const identity = buildMarketSearchQuery(
    { name: reference.title, brand: reference.brand, model: reference.model },
    query.category,
  );
  // A code inferred on the candidate must not override an explicitly named
  // series on the query (e.g. model Grow, title Grow 1234). Numeric-series
  // checks below still enforce the requested number; declared metadata stays authoritative.
  const inferredCandidateModel = !reference.model || (reference.brand && matchText(reference.model) === matchText(reference.brand));
  if (inferredCandidateModel && query.model && !modelCodes(query.model).length && identity.model && modelCodes(identity.model).length) identity.model = null;
  reference = {
    ...reference,
    brand: identity.brand ?? undefined,
    model: identity.model ?? undefined,
  };
  if (isAccessoryProduct(query.title) && !isAccessoryProduct(reference.title))
    return false;
  if (
    query.brand &&
    reference.brand &&
    matchText(reference.brand) !== matchText(query.brand) &&
    !(
      contains(query.brand, reference.brand) &&
      contains(reference.title, query.brand) &&
      (query.model === null || query.brand.endsWith(` ${query.model}`))
    )
  )
    return false;
  if (
    reference.category &&
    query.category &&
    matchText(reference.category) !== matchText(query.category)
  )
    return false;
  if (
    query.model &&
    reference.model &&
    matchText(reference.model) !== matchText(query.model)
  )
    return false;
  const expectedWheels = marketWheelVariant(query.title);
  const actualWheels = marketWheelVariant(reference.title);
  if (
    expectedWheels === 'CONFLICT' ||
    actualWheels === 'CONFLICT' ||
    (expectedWheels && actualWheels && actualWheels !== expectedWheels)
  )
    return false;
  const expectedNumbers = declaredModelNumbers(query.title, query.model);
  const actualNumbers = declaredModelNumbers(reference.title, query.model);
  if (expectedNumbers.some((code) => !actualNumbers.includes(code)))
    return false;
  const requestedCodes = modelCodes(`${query.model ?? ''} ${query.title}`);
  const candidateCodes = modelCodes(
    `${reference.model ?? ''} ${reference.title}`,
  );
  if (requestedCodes.some((code) => !candidateCodes.includes(code)))
    return false;
  if (
    requestedCodes.length &&
    candidateCodes.some((code) => !requestedCodes.includes(code))
  )
    return false;
  const tier = ['plus', 'pro', 'max', 'mini', 'ultra', 'natural'];
  const variants = (text: string, terms: readonly string[]) =>
    terms.filter((term) => contains(text, term));
  const expectedTiers = variants(`${query.model ?? ''} ${query.title}`, tier);
  const actualTiers = variants(
    `${reference.model ?? ''} ${reference.title}`,
    tier,
  );
  if (
    expectedTiers.length &&
    actualTiers.length &&
    (expectedTiers.some((term) => !actualTiers.includes(term)) ||
      actualTiers.some((term) => !expectedTiers.includes(term)))
  )
    return false;
  // An explicitly named base model cannot silently become a Pro/Plus/etc model.
  if (query.model && !expectedTiers.length && actualTiers.length) return false;
  const colors = (text: string) =>
    [
      ['black', 'đen'],
      ['white', 'trắng'],
      ['pink', 'hồng'],
      ['blue', 'xanh'],
      ['grey', 'gray'],
    ].flatMap((terms, index) =>
      terms.some((term) => contains(text, term)) ? [index] : [],
    );
  const expectedColors = colors(query.title);
  const actualColors = colors(reference.title);
  if (
    expectedColors.length &&
    actualColors.length &&
    !expectedColors.some((color) => actualColors.includes(color))
  )
    return false;
  const expectedSpecs = productSpecifications(query.title);
  const actualSpecs = productSpecifications(reference.title);
  for (const [axis, values] of expectedSpecs) {
    const other = actualSpecs.get(axis);
    if (other?.length && !values.some((value) => other.includes(value)))
      return false;
  }
  const expectedSizes = clothingSizes(query.title);
  const actualSizes = clothingSizes(reference.title);
  if (
    expectedSizes.length &&
    actualSizes.length &&
    !expectedSizes.some((size) => actualSizes.includes(size))
  )
    return false;
  if (
    query.brand &&
    !contains(reference.brand ?? '', query.brand) &&
    !looselyContains(reference.title, query.brand)
  )
    return false;
  if (
    query.model &&
    !contains(reference.model ?? '', query.model) &&
    !looselyContains(reference.title, query.model)
  )
    return false;
  if (query.brand && query.model) return true;
  if (query.model && requestedCodes.length) {
    const codeTokens = new Set(requestedCodes.flatMap(code => [code, code.replace(/\d+$/u, '')]));
    const core = tokens(query.title).filter(token => !optionalDescriptionTokens.has(token) && !codeTokens.has(token) && !/^\d/u.test(token));
    const actual = new Set(tokens(reference.title));
    // Exact code + strong product-type overlap; optional sales prose may differ.
    // With no useful type context, keep the cautious name-only path below.
    if (core.length >= 2) return core.filter(token => actual.has(token)).length / core.length >= 0.8;
  }
  const titleTokens = new Set(tokens(reference.title));
  const wanted = distinctiveTitleTokens(query);
  const missing = wanted.filter(token => !titleTokens.has(token) && !(token.length >= 4 && compact(reference.title).includes(token)));
  // One descriptive word may differ ("phát sáng" vs "bánh sáng") only when the candidate
  // names no other distinctive identity of its own (Dreamer Luxe must not match Serina Luxe).
  const extra = distinctiveTitleTokens({ ...query, title: reference.title, brand: reference.brand ?? query.brand, model: reference.model ?? query.model })
    .filter(token => !wanted.includes(token));
  if (missing.length > (wanted.length >= 3 && !extra.length ? 1 : 0)) return false;
  const expected = tokens(query.title);
  const actual = new Set(tokens(reference.title));
  const score = expected.length
    ? expected.filter((token) => actual.has(token)).length / expected.length
    : 0;
  return score >= PRICING_POLICY.externalMinimumTitleScore;
}
export function referenceMatchingFactor(
  reference: Pick<ExternalPriceReference, 'title'>,
  query: MarketSearchQuery,
): number {
  // Missing attributes mean less precise evidence; an explicit conflict is rejected above.
  const expected = PRICING_POLICY.variantTerms.filter((term) =>
    contains(query.title, term),
  );
  const missingVariant = expected.some(
    (term) => !contains(reference.title, term),
  );
  const missingWheelInfo =
    marketWheelVariant(query.title) && !marketWheelVariant(reference.title);
  const expectedSpecs = productSpecifications(query.title);
  const actualSpecs = productSpecifications(reference.title);
  const missingSpecs = [...expectedSpecs.keys()].some(
    (axis) => !actualSpecs.has(axis),
  );
  const missingSize =
    clothingSizes(query.title).length > 0 &&
    !clothingSizes(reference.title).length;
  const ambiguousBrand =
    query.brand &&
    (query.model
      ? query.brand.endsWith(` ${query.model}`)
      : query.brand.split(' ').length > 1);
  return missingVariant ||
    missingWheelInfo ||
    missingSpecs ||
    missingSize ||
    ambiguousBrand
    ? 0.65
    : 1;
}
function canonicalUrl(value: unknown): string | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (typeof value !== 'string' || value.length > 2000)
    throw new Error('Invalid reference URL');
  const url = new URL(value);
  if (
    !['http:', 'https:'].includes(url.protocol) ||
    url.username ||
    url.password
  )
    throw new Error('Invalid reference URL');
  url.hash = '';
  const trackingKeys = Array.from(url.searchParams.keys()).filter(
    (key) => key.startsWith('utm_') || ['gclid', 'fbclid'].includes(key),
  );
  for (const key of trackingKeys) url.searchParams.delete(key);
  url.searchParams.sort();
  return url.toString();
}
export function normalizeExternalReferences(
  items: unknown,
  query: MarketSearchQuery,
  capturedAt = new Date().toISOString(),
): ExternalPriceReference[] {
  if (!Array.isArray(items)) return [];
  const references: ExternalPriceReference[] = [];
  const seen = new Set<string>();
  // Bound processing and output independently; do not forward raw provider objects to pricing/AI.
  for (const item of items.slice(0, PRICING_POLICY.externalMaxResults * 4)) {
    if (!item || typeof item !== 'object') continue;
    const raw: Record<string, unknown> = item;
    const validPrice = (value: unknown): value is number =>
      typeof value === 'number' &&
      Number.isSafeInteger(value) &&
      value > 0 &&
      value <= PRICING_POLICY.maxPrice;
    if (
      typeof raw.title !== 'string' ||
      raw.title.trim().length < 3 ||
      raw.title.length > 200 ||
      !validPrice(raw.price) ||
      raw.currency !== 'VND' ||
      typeof raw.source !== 'string' ||
      !raw.source.trim() ||
      raw.source.length > 80 ||
      (raw.listingType != null && raw.listingType !== 'SALE') ||
      raw.isGiveaway === true ||
      /\b(?:cho thue|tra gop|rental|installment)\b/.test(
        matchText(raw.title),
      ) ||
      /\b(cho tang|giveaway|mien phi|free exchange)\b/.test(
        matchText(raw.title),
      )
    )
      continue;
    const condition =
      raw.condition == null || raw.condition === 'UNKNOWN'
        ? 'UNKNOWN'
        : raw.condition === 'FAIR'
          ? 'USED'
          : Object.values(ProductCondition).find(
              (value) => value === raw.condition,
            );
    const usageDuration = Object.values(UsageDuration).find(
      (value) => value === raw.usageDuration,
    );
    if (
      (raw.condition != null && !condition) ||
      (raw.usageDuration != null && !usageDuration) ||
      (raw.hasDefects != null && typeof raw.hasDefects !== 'boolean')
    )
      continue;
    const time = raw.capturedAt ?? capturedAt;
    if (
      typeof time !== 'string' ||
      !Number.isFinite(Date.parse(time)) ||
      Date.parse(time) > Date.now() + 300000
    )
      continue;
    let sourceUrl: string | undefined;
    try {
      sourceUrl = canonicalUrl(raw.sourceUrl);
    } catch {
      continue;
    }
    const reference: ExternalPriceReference = {
      title: raw.title.trim(),
      price: raw.price,
      currency: 'VND',
      source: raw.source.trim(),
      sourceUrl,
      capturedAt: new Date(time).toISOString(),
      condition,
      usageDuration,
      hasDefects:
        typeof raw.hasDefects === 'boolean' ? raw.hasDefects : undefined,
      originalPrice: validPrice(raw.originalPrice)
        ? raw.originalPrice
        : undefined,
      brand:
        typeof raw.brand === 'string'
          ? raw.brand.trim().slice(0, 100)
          : undefined,
      model:
        typeof raw.model === 'string'
          ? raw.model.trim().slice(0, 100)
          : undefined,
      category:
        typeof raw.category === 'string'
          ? raw.category.trim().slice(0, 100)
          : undefined,
    };
    if (
      isAccessoryReference(reference.title, query) ||
      isComboReference(reference.title, query) ||
      !externalReferenceMatches(reference, query)
    )
      continue;
    const merchant = sourceUrl
      ? new URL(sourceUrl).hostname.replace(/^www\./, '')
      : normalizePricingText(reference.source);
    // A classifieds page lists several different items under one URL.
    const identity = `${sourceUrl ?? merchant}|${matchText(reference.title)}|${sourceUrl ? '' : reference.price}`;
    const merchantProduct = `${merchant}|${query.brand && query.model ? `${query.brand}|${query.model}` : matchText(query.title)}|${reference.price}`;
    if (seen.has(identity) || seen.has(merchantProduct)) continue;
    seen.add(identity);
    seen.add(merchantProduct);
    references.push(reference);
    if (references.length >= PRICING_POLICY.externalMaxResults) break;
  }
  return references;
}
