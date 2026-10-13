import { lookup } from 'node:dns/promises';
import type { LookupAddress } from 'node:dns';
import { request } from 'node:https';
import { isIP } from 'node:net';
import type {
  ExternalPriceReference,
  MarketSearchQuery,
} from './pricing.types.js';
import {
  externalReferenceMatches,
  normalizeExternalReferences,
} from './external-market.validation.js';
import { normalizePricingText, PRICING_POLICY } from './pricing.policy.js';
import { extractVndSearchPrice } from './vnd-price.js';
import { isRecord } from './openrouter-web-search.validation.js';

export const RETAIL_VERIFICATION_POLICY = {
  maxPages: 1,
  timeoutMs: 2500,
  maxBytes: 384 * 1024,
} as const;
export interface RetailVerification {
  reference?: ExternalPriceReference;
  detail: string;
}

function productUrl(value: string, query: MarketSearchQuery): URL | undefined {
  try {
    const url = new URL(value);
    // This is a documented first-party NEW catalog, not an arbitrary merchant/used listing.
    // No credentials, custom ports, query-based endpoints, broad domains or redirects.
    if (
      url.protocol !== 'https:' ||
      url.username ||
      url.password ||
      url.port ||
      url.search ||
      url.hash ||
      !['chilux.vn', 'www.chilux.vn'].includes(url.hostname) ||
      !url.pathname.startsWith('/san-pham/') ||
      normalizePricingText(query.brand) !== 'chilux' ||
      !query.model ||
      !/nôi|cũi/u.test(query.title) ||
      /nệm|quây|combo|trọn bộ|\+/u.test(query.title)
    )
      return undefined;
    const path = decodeURIComponent(url.pathname).replace(/[-/]/gu, ' ');
    return externalReferenceMatches({ title: path }, query) ? url : undefined;
  } catch {
    return undefined;
  }
}
export function canVerifyOfficialRetail(
  value: string,
  query: MarketSearchQuery,
): boolean {
  return !!productUrl(value, query);
}

function decodeEntities(text: string): string {
  return text
    .replace(/&quot;/giu, '"')
    .replace(/&#0*39;|&apos;/giu, "'")
    .replace(/&amp;/giu, '&')
    .replace(/&lt;/giu, '<')
    .replace(/&gt;/giu, '>')
    .replace(/&nbsp;/giu, ' ')
    .replace(/&#(\d+);/gu, (raw: string, digits: string) => {
      const point = Number(digits);
      return point > 0 && point <= 0x10ffff ? String.fromCodePoint(point) : raw;
    });
}
/** Consume source-owned WooCommerce variation data; never infer a price from unlabelled text. */
export function parseOfficialRetailProduct(
  html: string,
  sourceUrl: string,
  query: MarketSearchQuery,
): RetailVerification {
  if (!productUrl(sourceUrl, query))
    return { detail: 'UNAPPROVED_PRODUCT_URL' };
  const heading = /<h1\b[^>]*>([\s\S]*?)<\/h1>/iu.exec(html)?.[1];
  const title = heading
    ? decodeEntities(heading.replace(/<[^>]*>/gu, ' '))
        .replace(/\s+/gu, ' ')
        .trim()
    : '';
  if (
    !title ||
    title.length > 200 ||
    !externalReferenceMatches({ title }, query)
  )
    return { detail: 'SOURCE_PAGE_MODEL_MISMATCH' };
  const attribute = /data-product_variations\s*=\s*(['"])([\s\S]*?)\1/iu.exec(
    html,
  )?.[2];
  if (!attribute) return { detail: 'NO_VERIFIABLE_VARIANT_DATA' };
  let variants: unknown;
  try {
    variants = JSON.parse(decodeEntities(attribute));
  } catch {
    return { detail: 'INVALID_VARIANT_DATA' };
  }
  if (!Array.isArray(variants) || variants.length > 100)
    return { detail: 'INVALID_VARIANT_DATA' };
  const exact = variants.filter(isRecord).filter((value) => {
    if (!isRecord(value.attributes)) return false;
    const attributes = value.attributes;
    return (
      Object.keys(attributes).length === 2 &&
      attributes['attribute_pa_chon-phien-ban'] === 'noi' &&
      attributes['attribute_pa_chon-quay'] === 'khong-chon-quay'
    );
  });
  if (exact.length !== 1)
    return { detail: 'SINGLE_PRODUCT_VARIANT_UNRESOLVED' };
  const variant: Record<string, unknown> = exact[0];
  const price = variant.display_price;
  const originalPrice = variant.display_regular_price;
  const valid = (value: unknown): value is number =>
    typeof value === 'number' &&
    Number.isSafeInteger(value) &&
    value > 0 &&
    value <= PRICING_POLICY.maxPrice;
  if (
    variant.is_in_stock !== true ||
    !valid(price) ||
    !valid(originalPrice) ||
    originalPrice < price
  )
    return { detail: 'INVALID_OR_UNAVAILABLE_VARIANT_PRICE' };
  if (typeof variant.price_html !== 'string')
    return { detail: 'MISSING_VARIANT_CURRENCY_EVIDENCE' };
  const priceHtml = decodeEntities(variant.price_html);
  const currentHtml =
    /<ins\b[^>]*>([\s\S]*?)<\/ins>/iu.exec(priceHtml)?.[1] ?? priceHtml;
  const amount = extractVndSearchPrice(
    decodeEntities(currentHtml.replace(/<[^>]*>/gu, ' ')),
  );
  if (!('price' in amount) || amount.price !== price)
    return { detail: 'CONFLICTING_VARIANT_PRICE_OR_CURRENCY' };
  // The manufacturer explicitly prices the bare cot variant. Generic JSON-LD can be stale
  // or describe a different bundle; it cannot override the active variation's displayed price.
  const reference = normalizeExternalReferences(
    [
      {
        title,
        price,
        originalPrice,
        currency: 'VND',
        source: new URL(sourceUrl).hostname,
        sourceUrl,
        capturedAt: new Date().toISOString(),
        brand: query.brand,
        model: query.model,
        condition: 'NEW',
      },
    ],
    query,
  )[0];
  return reference
    ? { reference, detail: 'OFFICIAL_NEW_RETAIL_VARIANT' }
    : { detail: 'SOURCE_REFERENCE_VALIDATION_FAILED' };
}

export function isPublicIPv4(value: string): boolean {
  if (isIP(value) !== 4) return false;
  const [a, b, c] = value.split('.').map(Number);
  return !(
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && (b === 168 || b === 0 || (b === 88 && c === 99))) ||
    (a === 198 && (b === 18 || b === 19 || (b === 51 && c === 100))) ||
    (a === 203 && b === 0 && c === 113)
  );
}

export async function verifyOfficialRetail(
  sourceUrl: string,
  query: MarketSearchQuery,
  timeoutMs: number = RETAIL_VERIFICATION_POLICY.timeoutMs,
): Promise<RetailVerification> {
  const url = productUrl(sourceUrl, query);
  if (!url) return { detail: 'UNAPPROVED_PRODUCT_URL' };
  const signal = AbortSignal.timeout(
    Math.max(1, Math.min(timeoutMs, RETAIL_VERIFICATION_POLICY.timeoutMs)),
  );
  try {
    const addresses = await new Promise<LookupAddress[]>((resolve, reject) => {
      const abort = () => reject(new Error('Source deadline'));
      signal.addEventListener('abort', abort, { once: true });
      lookup(url.hostname, { all: true, family: 4 })
        .then(resolve, reject)
        .finally(() => signal.removeEventListener('abort', abort));
    });
    // all:true yields an array; check every answer and pin one public address for the TLS request.
    if (
      !Array.isArray(addresses) ||
      !addresses.length ||
      addresses.some((item) => !isPublicIPv4(item.address)) ||
      signal.aborted
    )
      return { detail: 'UNSAFE_OR_UNRESOLVED_SOURCE_ADDRESS' };
    const address = addresses[0];
    return await new Promise<RetailVerification>((resolve) => {
      let settled = false;
      const finish = (result: RetailVerification) => {
        if (!settled) {
          settled = true;
          resolve(result);
        }
      };
      const req = request(
        url,
        {
          method: 'GET',
          signal,
          family: 4,
          lookup: (_host, _options, callback) =>
            callback(null, address.address, 4),
          headers: {
            Accept: 'text/html,application/xhtml+xml',
            'Accept-Encoding': 'identity',
            'User-Agent': 'MamihubMarketVerification/1.0',
          },
        },
        (response) => {
          // Never follow Location, challenge pages, paywalls or non-HTML responses.
          if (
            response.statusCode !== 200 ||
            !/^(?:text\/html|application\/xhtml\+xml)/iu.test(
              String(response.headers['content-type'] ?? ''),
            )
          ) {
            finish({
              detail:
                response.statusCode &&
                response.statusCode >= 300 &&
                response.statusCode < 400
                  ? 'SOURCE_REDIRECT_REJECTED'
                  : 'SOURCE_UNAVAILABLE',
            });
            response.destroy();
            return;
          }
          const chunks: Buffer[] = [];
          let bytes = 0;
          response.on('data', (chunk: Buffer) => {
            if (settled) return;
            bytes += chunk.length;
            if (bytes > RETAIL_VERIFICATION_POLICY.maxBytes) {
              finish({ detail: 'SOURCE_SIZE_LIMIT' });
              response.destroy();
              return;
            }
            chunks.push(chunk);
            const parsed = parseOfficialRetailProduct(
              Buffer.concat(chunks).toString('utf8'),
              sourceUrl,
              query,
            );
            if (parsed.reference) {
              finish(parsed);
              response.destroy();
            } // Stop before reviews/contact/footer content.
          });
          response.on('end', () =>
            finish(
              parseOfficialRetailProduct(
                Buffer.concat(chunks).toString('utf8'),
                sourceUrl,
                query,
              ),
            ),
          );
          response.on('error', () => finish({ detail: 'SOURCE_READ_FAILED' }));
        },
      );
      req.on('error', () =>
        finish({
          detail: signal.aborted ? 'SOURCE_TIMEOUT' : 'SOURCE_REQUEST_FAILED',
        }),
      );
      req.end();
    });
  } catch {
    return {
      detail: signal.aborted ? 'SOURCE_TIMEOUT' : 'SOURCE_LOOKUP_FAILED',
    };
  }
}
