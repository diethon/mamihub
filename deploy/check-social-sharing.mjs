// Read-only production smoke check. No credentials, browser or JavaScript execution.
// node deploy/check-social-sharing.mjs https://app.mamihub.shop [PRODUCT_ID_1 PRODUCT_ID_2]
import assert from 'node:assert/strict';

const origin = new URL(process.argv[2] ?? 'https://app.mamihub.shop').origin;
assert.equal(new URL(origin).protocol, 'https:', 'Use the public HTTPS origin');
const agents = ['facebookexternalhit/1.1', 'Facebot', 'Zalo', 'Mozilla/5.0'];
const decode = value => value.replace(/&(amp|lt|gt|quot|#39);/g, (_, entity) => ({ amp: '&', lt: '<', gt: '>', quot: '"', '#39': "'" })[entity]);
const attribute = (tag, name) => new RegExp(`\\b${name}=["']([^"']*)["']`, 'i').exec(tag)?.[1];
async function get(path, agent = agents[0], method = 'GET') {
  return fetch(new URL(path, origin), { method, headers: { 'User-Agent': agent }, redirect: 'error', signal: AbortSignal.timeout(15000) });
}
async function json(path) {
  const response = await get(path);
  assert.equal(response.status, 200, `JSON API ${path}`);
  assert.match(response.headers.get('content-type') ?? '', /application\/json/);
  return response.json();
}
function metadata(html) {
  const head = /<head\b[^>]*>([\s\S]*?)<\/head>/i.exec(html)?.[1];
  assert.ok(head, 'Raw HTML must contain a head');
  const result = new Map();
  for (const [tag] of head.matchAll(/<meta\b[^>]*>/gi)) {
    const key = attribute(tag, 'property') ?? attribute(tag, 'name');
    if (!key || !/^(og:|twitter:|description$)/.test(key)) continue;
    assert.ok(!result.has(key), `Duplicate metadata: ${key}`);
    result.set(key, decode(attribute(tag, 'content') ?? ''));
  }
  return { result, head };
}

let ids = process.argv.slice(3);
if (!ids.length) ids = (await json('/api/products?limit=2')).items.map(product => product.id);
assert.ok(new Set(ids).size >= 2, 'Supply at least two different public products');
const previews = [];
for (const id of ids) {
  const product = await json(`/api/products/${encodeURIComponent(id)}`);
  const canonical = new URL(`/products/${encodeURIComponent(product.slug)}`, origin).href;
  let expectedHead;
  let tags;
  for (const agent of agents) {
    const response = await get(`/products/${encodeURIComponent(id)}?fbclid=smoke-check`, agent);
    assert.equal(response.status, 200, `${id} / ${agent}`);
    assert.match(response.headers.get('content-type') ?? '', /text\/html/);
    assert.equal(response.headers.get('cache-control'), 'no-store');
    const html = await response.text();
    const parsed = metadata(html);
    tags = parsed.result;
    assert.equal(tags.get('og:type'), 'product');
    assert.equal(tags.get('og:site_name'), 'Mamihub');
    assert.equal(tags.get('og:url'), canonical);
    assert.ok(tags.get('og:title')?.includes(product.name), 'Title must contain product name');
    const price = product.listingType === 'FREE_EXCHANGE' ? '0đ' : `${new Intl.NumberFormat('vi-VN').format(product.price)} ₫`;
    assert.ok(tags.get('og:title')?.includes(price), 'Title must contain authoritative price');
    assert.ok(tags.get('og:description')?.includes(product.conditionDescription), 'Description must contain condition');
    assert.equal(tags.get('twitter:card'), 'summary_large_image');
    assert.equal(tags.get('twitter:image'), tags.get('og:image'));
    assert.ok(parsed.head.includes(`href="${canonical}"`), 'Canonical link must match product URL');
    assert.match(html, /src="\/assets\/[^"\s]+\.js"/);
    assert.match(html, /id="root"/);
    assert.ok(!html.includes('smoke-check'), 'Tracking must not enter metadata');
    if (expectedHead) assert.equal(parsed.head, expectedHead, 'Browsers/crawlers must receive identical metadata');
    expectedHead = parsed.head;
  }
  const imageUrl = tags.get('og:image');
  assert.equal(new URL(imageUrl).protocol, 'https:');
  const image = await get(imageUrl);
  assert.equal(image.status, 200, 'Public preview image must load without cookies');
  assert.match(image.headers.get('content-type') ?? '', /^image\/(jpeg|png|webp)/);
  const bytes = await image.arrayBuffer();
  assert.ok(bytes.byteLength > 0);
  const head = await get(`/products/${encodeURIComponent(id)}`, agents[0], 'HEAD');
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  const slugPage = await get(`/products/${encodeURIComponent(product.slug)}/`);
  assert.equal(slugPage.status, 200, 'Stored slug and trailing slash must work');
  assert.equal(metadata(await slugPage.text()).result.get('og:url'), canonical);
  previews.push({ id, canonical, title: tags.get('og:title'), image: imageUrl, imageBytes: bytes.byteLength });
}
assert.equal(new Set(previews.map(preview => preview.canonical)).size, ids.length);

const missing = await get('/products/social-preview-missing-product-check');
assert.equal(missing.status, 404, 'Unknown products must not return a soft 200');
const missingHtml = await missing.text();
assert.match(missingHtml, /noindex/);
assert.ok(!missingHtml.includes('og:image'));
for (const path of ['/products', '/login']) {
  const page = await get(path);
  assert.equal(page.status, 200, `SPA route ${path}`);
  assert.match(await page.text(), /id="root"/);
}
const ownListings = await get('/api/users/me/products');
assert.equal(ownListings.status, 401, 'Protected listing API must still require authentication');
console.log(JSON.stringify({ ok: true, origin, previews, agents, missingProduct: 404, protectedApi: 401 }, null, 2));
