import { normalizePricingText, PRICING_POLICY } from './pricing.policy.js';

export type PriceResult =
  | { price: number }
  | { rejection: 'NO_PRICE' | 'AMBIGUOUS_PRICE' | 'UNSUPPORTED_CURRENCY' };
export type PriceDetail =
  | 'VERIFIED_PRICE'
  | 'NO_AMOUNT_IN_SOURCE'
  | 'UNSUPPORTED_PRICE_FORMAT'
  | 'MISSING_CURRENCY_CONTEXT'
  | 'OTHER_CURRENCY'
  | 'PRICE_RANGE'
  | 'VAGUE_PRICE'
  | 'INVALID_AMOUNT'
  | 'OLD_PRICE_ONLY'
  | 'AUXILIARY_ONLY'
  | 'MULTIPLE_UNLABELLED_PRICES'
  | 'CURRENT_PRICE_UNRESOLVED'
  | 'OMITTED_EXCERPT_RELATIONSHIP';
export interface DetectedPrice {
  token: string;
  price: number;
  currency: 'VND' | 'UNKNOWN';
  role: 'CURRENT' | 'OLD' | 'AUXILIARY' | 'VAGUE' | 'UNLABELLED';
  excerpt: number;
}
export interface PriceAnalysis {
  result: PriceResult;
  detail: PriceDetail;
  candidates: DetectedPrice[];
  detectedCurrency: 'VND' | 'OTHER' | 'NONE' | 'MIXED';
}
const currency = '(?:vnđ|vnd|đồng|₫|đ)(?!\\p{L})';
const number = '(?:\\d{1,3}(?:[.,\\s]\\d{3})+|\\d+)';
const groupedNumber = '\\d{1,3}(?:[.,\\s]\\d{3})+';
const amountPattern = new RegExp(
  `(?<![\\p{L}\\d.,])(?:\\d+\\s*triệu\\s+\\d{1,3}\\s*(?:nghìn|ngàn)(?:\\s*${currency})?|\\d+(?:[.,]\\d{1,2})?\\s*triệu(?:\\s*${currency})?|\\d{1,3}(?:[.,\\s]\\d{3})+(?:\\s*${currency})?|\\d+\\s*${currency})(?![\\p{L}\\d]|[.,]\\d)`,
  'gu',
);
const oldLabel =
  /(?:giá\s*(?:cũ|gốc|niêm yết|ban đầu)|trước đây|original price|list price|was)\s*[:：]?\s*$/u;
const currentLabel =
  /(?:giá\s*(?:bán|hiện tại|khuyến mãi|khuyến mại|ưu đãi|sau giảm)|khuyến mãi|khuyến mại|chỉ còn|nay còn|còn|sale price|now)\s*[:：]?\s*$/u;
const vietnamesePriceLabel =
  /(?:giá(?:\s*(?:bán|hiện tại|khuyến mãi|khuyến mại|ưu đãi|sau giảm|cũ|gốc|niêm yết|ban đầu))?|chỉ còn|nay còn)\s*[:：]?\s*$/u;
const auxiliaryLabel =
  /(?:phí\s*(?:ship|vận chuyển|giao hàng)|tiền cọc|đặt cọc|trả góp|thuê|phụ kiện|khay|đệm lót)\s*[:：]?\s*$/u;
const accessoryPriceLabel = /(?:phụ kiện|khay|đệm lót)\s*[:：]?\s*$/u;
const vagueLabel =
  /(?:khoảng|tầm|ước tính|approx|about)\s*(?:giá\s*)?[:：]?\s*$/u;
const rangePattern = new RegExp(
  `${number}\\s*(?:${currency}|triệu)\\s*[-–—~]\\s*\\d|${number}\\s*[-–—~]\\s*${number}\\s*(?:${currency}|triệu)|${groupedNumber}\\s*[-–—~]\\s*${groupedNumber}`,
  'u',
);

/** Only source text qualifies. Labels must immediately precede each amount. */
export function extractVndSearchPrice(snippet: string): PriceResult {
  return analyzeVndSearchPrice(snippet).result;
}

export function analyzeVndSearchPrice(
  snippet: string,
  context: { productIsAccessory?: boolean } = {},
): PriceAnalysis {
  const text = normalizePricingText(
    snippet
      .replace(/&nbsp;|&#160;/giu, ' ')
      .replace(/&#8363;|&#x20ab;/giu, '₫')
      .replace(/\^\{(đ|₫|vnđ|vnd)\}/giu, '$1'),
  );
  const otherCurrency = /\$|€|£|¥|\b(?:usd|eur|gbp|cny|jpy|rmb)\b/u.test(text);
  const candidates: DetectedPrice[] = [];
  // Label/amount relationships must be local to one source highlight.
  const excerpts = text.split(/\[\s*\.{3}\s*\]|\s\.{3}\s/u);
  for (const [excerpt, part] of excerpts.entries()) {
    const matches = [...part.matchAll(amountPattern)];
    for (const [index, match] of matches.entries()) {
      const value = match[0];
      const compound = /^(\d+)\s*triệu\s+(\d{1,3})\s*(?:nghìn|ngàn)/u.exec(
        value,
      );
      const million = /^(\d+(?:[.,]\d{1,2})?)\s*triệu/u.exec(value);
      const price = compound
        ? Number(compound[1]) * 1000000 + Number(compound[2]) * 1000
        : million
          ? Math.round(Number(million[1].replace(',', '.')) * 1000000)
          : Number(value.replace(/[^\d]/g, ''));
      const start = match.index;
      const previous = matches[index - 1];
      const before = part
        .slice(previous ? previous.index + previous[0].length : 0, start)
        .slice(-100)
        .replace(/[*_#]/gu, '');
      const after = part.slice(
        start + value.length,
        matches[index + 1]?.index ?? part.length,
      );
      const kind = vagueLabel.test(before)
        ? 'VAGUE'
        : context.productIsAccessory &&
            accessoryPriceLabel.test(before) &&
            !/^\s*\/(?:tháng|month|ngày)|^\s*(?:mỗi tháng|per month)/u.test(
              after,
            ) &&
            !/cho thuê|trả góp|đặt cọc|tiền cọc/u.test(text)
          ? 'CURRENT'
          : auxiliaryLabel.test(before) ||
              /^\s*\/(?:tháng|month|ngày)|^\s*(?:mỗi tháng|per month)/u.test(
                after,
              )
            ? 'AUXILIARY'
            : oldLabel.test(before) ||
                (/~~\s*$/u.test(before) && /^\s*~~/u.test(after))
              ? 'OLD'
              : currentLabel.test(before)
                ? 'CURRENT'
                : 'UNLABELLED';
      const vnd =
        new RegExp(currency, 'u').test(value) ||
        /triệu/u.test(value) ||
        vietnamesePriceLabel.test(before);
      candidates.push({
        price,
        token: value.trim(),
        currency: vnd ? 'VND' : 'UNKNOWN',
        role: kind,
        excerpt,
      });
    }
  }
  const vndDetected =
    candidates.some((item) => item.currency === 'VND') ||
    new RegExp(currency, 'u').test(text) ||
    /triệu/u.test(text);
  const detectedCurrency = otherCurrency
    ? vndDetected
      ? 'MIXED'
      : 'OTHER'
    : vndDetected
      ? 'VND'
      : 'NONE';
  const reject = (
    rejection: 'NO_PRICE' | 'AMBIGUOUS_PRICE' | 'UNSUPPORTED_CURRENCY',
    detail: PriceDetail,
  ): PriceAnalysis => ({
    result: { rejection },
    detail,
    candidates,
    detectedCurrency,
  });
  const accept = (price: number): PriceAnalysis => ({
    result: { price },
    detail: 'VERIFIED_PRICE',
    candidates,
    detectedCurrency,
  });
  if (otherCurrency) return reject('UNSUPPORTED_CURRENCY', 'OTHER_CURRENCY');
  const amounts = candidates.filter((item) => item.currency === 'VND');
  if (!amounts.length)
    return reject(
      'NO_PRICE',
      candidates.length
        ? 'MISSING_CURRENCY_CONTEXT'
        : /\d\s*(?:k|nghìn|ngàn|đ|₫|vnđ|vnd)\b/u.test(text)
          ? 'UNSUPPORTED_PRICE_FORMAT'
          : 'NO_AMOUNT_IN_SOURCE',
    );
  const rangeText = text.replace(/\[\s*\.{3}\s*\]|\s\.{3}\s/gu, ' ');
  if (
    rangePattern.test(rangeText) ||
    /giá\s+từ|khoảng\s*giá|starting at|\bfrom\s+\d/u.test(text)
  )
    return reject('AMBIGUOUS_PRICE', 'PRICE_RANGE');
  if (amounts.some((item) => item.role === 'VAGUE'))
    return reject('AMBIGUOUS_PRICE', 'VAGUE_PRICE');
  // Once a Vietnamese price label establishes context, extra unmarked grouped amounts
  // can be old prices or other products. Never silently discard them to accept one amount.
  if (candidates.some((item) => item.currency === 'UNKNOWN'))
    return reject('AMBIGUOUS_PRICE', 'MULTIPLE_UNLABELLED_PRICES');
  if (
    amounts.some(
      (item) =>
        !Number.isSafeInteger(item.price) ||
        item.price <= 0 ||
        item.price > PRICING_POLICY.maxPrice,
    )
  )
    return reject('AMBIGUOUS_PRICE', 'INVALID_AMOUNT');
  const distinct = new Set(amounts.map((item) => item.price));
  if (
    distinct.size === 1 &&
    amounts.every((item) => item.role !== 'OLD' && item.role !== 'AUXILIARY') &&
    !/trả\s*góp|tra\s*gop|installment|deposit|đặt\s*trước|down payment|shipping fee|monthly|cho thuê/u.test(
      text,
    )
  )
    return accept(amounts[0].price);
  if (amounts.every((item) => item.role === 'OLD'))
    return reject('AMBIGUOUS_PRICE', 'OLD_PRICE_ONLY');
  if (amounts.every((item) => item.role === 'AUXILIARY'))
    return reject('AMBIGUOUS_PRICE', 'AUXILIARY_ONLY');
  const current = new Set(
    amounts.filter((item) => item.role === 'CURRENT').map((item) => item.price),
  );
  if (amounts.some((item) => item.role === 'UNLABELLED'))
    return reject('AMBIGUOUS_PRICE', 'MULTIPLE_UNLABELLED_PRICES');
  if (current.size !== 1)
    return reject('AMBIGUOUS_PRICE', 'CURRENT_PRICE_UNRESOLVED');
  const price = [...current][0];
  if (amounts.some((item) => item.role === 'OLD' && item.price < price))
    return reject('AMBIGUOUS_PRICE', 'CURRENT_PRICE_UNRESOLVED');
  if (new Set(amounts.map((item) => item.excerpt)).size > 1)
    return reject('AMBIGUOUS_PRICE', 'OMITTED_EXCERPT_RELATIONSHIP');
  return accept(price);
}
