import { readFile } from 'node:fs/promises';
import { EventEmitter } from 'node:events';
import { Readable } from 'node:stream';
import type { RequestOptions } from 'node:https';
import type { IncomingMessage } from 'node:http';
import type { LookupAddress } from 'node:dns';
import { request } from 'node:https';
import {
  canVerifyOfficialRetail,
  isPublicIPv4,
  parseOfficialRetailProduct,
  RETAIL_VERIFICATION_POLICY,
  verifyOfficialRetail,
} from './official-retail-verification.js';
import { buildMarketSearchQuery } from './external-market.validation.js';

const dnsLookup = vi.hoisted(() =>
  vi.fn<(...args: unknown[]) => Promise<LookupAddress[]>>(),
);
vi.mock('node:dns/promises', () => ({ lookup: dnsLookup }));
vi.mock('node:https', () => ({ request: vi.fn() }));
const url =
  'https://chilux.vn/san-pham/noi-cui-da-nang-6-che-do-chilux-peace-natural/';
const query = buildMarketSearchQuery(
  {
    name: 'Nôi cũi đa năng 6 chế độ Chilux Peace Natural',
    brand: 'Chilux',
    model: 'Peace Natural',
  },
  'Thiết bị cho bé',
);
const html = await readFile(
  new URL('./fixtures/chilux-retail-product.html', import.meta.url),
  'utf8',
);

describe('source-owned product/variant pricing', () => {
  it('uses the exact bare cot, not the generic stale offer, range endpoint or bundle', () => {
    expect(parseOfficialRetailProduct(html, url, query)).toMatchObject({
      detail: 'OFFICIAL_NEW_RETAIL_VARIANT',
      reference: {
        title: expect.stringContaining('NATURAL'),
        price: 2590000,
        originalPrice: 3980000,
        currency: 'VND',
        condition: 'NEW',
        model: 'peace natural',
      },
    });
  });
  it('rejects foreign models, mattress/add-on requests, ambiguous/missing/out-of-stock variants', () => {
    expect(
      parseOfficialRetailProduct(html.replaceAll('NATURAL', 'PRO'), url, query)
        .reference,
    ).toBeUndefined();
    expect(
      canVerifyOfficialRetail(url, { ...query, title: `${query.title} + nệm` }),
    ).toBe(false);
    expect(
      parseOfficialRetailProduct('<h1>Chilux Peace Natural</h1>', url, query)
        .reference,
    ).toBeUndefined();
    expect(
      parseOfficialRetailProduct(
        html.replaceAll('&quot;noi&quot;', '&quot;nem&quot;'),
        url,
        query,
      ).reference,
    ).toBeUndefined();
    expect(
      parseOfficialRetailProduct(
        html.replaceAll('is_in_stock&quot;:true', 'is_in_stock&quot;:false'),
        url,
        query,
      ).reference,
    ).toBeUndefined();
  });
  it('requires displayed currency/current-price corroboration; ignores unrelated JSON-LD', () => {
    expect(
      parseOfficialRetailProduct(html.replaceAll('₫', '$'), url, query)
        .reference,
    ).toBeUndefined();
    expect(
      parseOfficialRetailProduct(
        html.replaceAll(
          'display_price&quot;:2590000',
          'display_price&quot;:999000',
        ),
        url,
        query,
      ).reference,
    ).toBeUndefined();
  });
});

describe('bounded source requests (mock HTTPS and DNS)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    dnsLookup.mockResolvedValue([{ address: '104.21.1.1', family: 4 }]);
  });
  function respond(
    chunks: Buffer[],
    statusCode = 200,
    contentType = 'text/html',
  ) {
    const response = Object.assign(Readable.from(chunks), {
      statusCode,
      headers: { 'content-type': contentType },
    });
    const req = Object.assign(new EventEmitter(), { end: () => {} });
    vi.mocked(request).mockImplementation((_target, _options, callback) => {
      req.end = () => {
        queueMicrotask(() => callback?.(response as IncomingMessage));
      };
      return req as ReturnType<typeof request>;
    });
    return { response, req };
  }
  it('pins public IPv4, stops after the product evidence and forwards no credentials', async () => {
    const transport = respond([
      Buffer.from(html),
      Buffer.alloc(RETAIL_VERIFICATION_POLICY.maxBytes * 2),
    ]);
    expect((await verifyOfficialRetail(url, query)).reference?.price).toBe(
      2590000,
    );
    expect(transport.response.destroyed).toBe(true);
    const options = vi.mocked(request).mock.calls[0][1] as RequestOptions;
    expect(options.headers).not.toHaveProperty('Authorization');
    expect(options).toMatchObject({
      family: 4,
      lookup: expect.any(Function),
      signal: expect.any(AbortSignal),
    });
    expect(request).toHaveBeenCalledOnce();
  });
  it.each([
    'http://chilux.vn/san-pham/a',
    'https://localhost/a',
    'https://127.0.0.1/a',
    'https://169.254.169.254/a',
    'https://chilux.vn.attacker.example/a',
    'https://name:secret@chilux.vn/san-pham/a',
    `${url}?redirect=http://localhost`,
    'https://chilux.vn:8443/san-pham/a',
  ])('blocks unapproved URL %s without DNS/network', async (target) => {
    expect(await verifyOfficialRetail(target, query)).toMatchObject({
      detail: 'UNAPPROVED_PRODUCT_URL',
    });
    expect(dnsLookup).not.toHaveBeenCalled();
    expect(request).not.toHaveBeenCalled();
  });
  it.each([
    '127.0.0.1',
    '10.0.0.1',
    '172.16.0.1',
    '192.168.0.1',
    '169.254.169.254',
    '100.64.0.1',
    '0.0.0.0',
    '198.18.0.1',
    '::1',
    '::ffff:127.0.0.1',
  ])('blocks private/reserved address %s', async (address) => {
    expect(isPublicIPv4(address)).toBe(false);
    dnsLookup.mockResolvedValue([{ address, family: 4 }]);
    expect((await verifyOfficialRetail(url, query)).reference).toBeUndefined();
    expect(request).not.toHaveBeenCalled();
  });
  it('rejects redirects, non-HTML responses and oversized bodies', async () => {
    respond([], 302);
    expect(await verifyOfficialRetail(url, query)).toMatchObject({
      detail: 'SOURCE_REDIRECT_REJECTED',
    });
    respond([], 200, 'application/json');
    expect((await verifyOfficialRetail(url, query)).reference).toBeUndefined();
    respond([Buffer.alloc(RETAIL_VERIFICATION_POLICY.maxBytes + 1)]);
    expect(await verifyOfficialRetail(url, query)).toMatchObject({
      detail: 'SOURCE_SIZE_LIMIT',
    });
  });
  it('times out unresolved DNS without starting HTTPS', async () => {
    dnsLookup.mockImplementation(() => new Promise(() => {}));
    expect(await verifyOfficialRetail(url, query, 10)).toMatchObject({
      detail: 'SOURCE_TIMEOUT',
    });
    expect(request).not.toHaveBeenCalled();
  });
});
