import { renderProductHtml, socialImage, DEFAULT_SOCIAL_IMAGE } from './social-metadata.js';

export const testShell = '<!doctype html><html lang="vi"><head><meta charset="UTF-8"><title>MamiHub</title><script type="module" src="/assets/index-test.js"></script><link rel="stylesheet" href="/assets/index-test.css"></head><body><div id="root"></div></body></html>';
export const testProduct = { slug: 'xe-day-cho-be', name: 'Xe đẩy cho bé', description: 'Xe còn tốt, đã vệ sinh sạch.', conditionDescription: 'Còn tốt', price: 350000, listingType: 'SALE' as const, images: ['https://res.cloudinary.com/test/image/upload/v123/mamihub/product.jpg'], imageAlt: 'Xe đẩy cho bé' };

describe('server-rendered social metadata', () => {
  it('provides unique metadata in the raw head, preserves the SPA assets/root, and canonicalizes to the trusted frontend origin', () => {
    const html = renderProductHtml(testShell, testProduct, 'https://app.example.test');
    const head = html.split('</head>')[0];
    expect(head).toContain('<title>Xe đẩy cho bé · 350.000 ₫ | MamiHub</title>');
    expect(head).toContain('property="og:title" content="Xe đẩy cho bé · 350.000 ₫ | MamiHub"');
    expect(head).toContain('property="product:price:amount" content="350000"');
    expect(head).toContain('property="product:price:currency" content="VND"');
    expect(head).toContain('property="og:description" content="350.000 ₫ · Tình trạng: Còn tốt · Xe còn tốt, đã vệ sinh sạch."');
    expect(head).toContain('property="og:type" content="product"');
    expect(head).toContain('property="og:site_name" content="Mamihub"');
    expect(head).toContain('property="og:url" content="https://app.example.test/products/xe-day-cho-be"');
    expect(head).toContain('rel="canonical" href="https://app.example.test/products/xe-day-cho-be"');
    expect(head).toContain('property="og:locale" content="vi_VN"');
    expect(head).toContain('name="twitter:card" content="summary_large_image"');
    expect(html).toContain('/assets/index-test.js');
    expect(html).toContain('/assets/index-test.css');
    expect(html).toContain('<div id="root"></div>');
    expect(html.match(/<title>/g)).toHaveLength(1);
    const other = renderProductHtml(testShell, { ...testProduct, slug: 'other', name: 'Ghế ăn', price: 100000 }, 'https://app.example.test');
    expect(other).toContain('content="Ghế ăn · 100.000 ₫ | MamiHub"');
    expect(other).not.toContain('350.000');
  });

  it('escapes quotes/HTML and preserves literal replacement syntax in product content', () => {
    const html = renderProductHtml(testShell, { ...testProduct, name: 'Tên $& </title><script>alert("x")</script>', imageAlt: '"><img src=x onerror=alert(1)>', description: '<p>Hàng tốt</p>\n<script>bad()</script> & "mới"' }, 'https://app.example.test');
    expect(html).not.toContain('<script>alert');
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('Tên $&amp;');
    expect(html).toContain('property="og:image:alt" content="&quot;&gt;"');
    expect(html.match(/<title>/g)).toHaveLength(1);
    expect(html).toContain('Hàng tốt bad() &amp; &quot;mới&quot;');
  });

  it('bounds description length and uses an honest free-exchange/empty-description fallback', () => {
    const html = renderProductHtml(testShell, { ...testProduct, listingType: 'FREE_EXCHANGE', price: 0, description: '' }, 'https://app.example.test');
    expect(html).toContain('Trao tặng miễn phí (0đ)');
    expect(html).toContain('Khám phá đồ dùng mẹ và bé');
    const long = renderProductHtml(testShell, { ...testProduct, description: 'bé '.repeat(500) }, 'https://app.example.test');
    const description = /property="og:description" content="([^"]*)"/.exec(long)?.[1];
    expect(Array.from(description ?? '').length).toBeLessThanOrEqual(200);
    expect(description).toMatch(/…$/);
  });

  it('transforms versioned Cloudinary images to a fixed JPEG without losing the version or folder', () => {
    expect(socialImage(testProduct.images, 'https://app.example.test')).toEqual({ url: 'https://res.cloudinary.com/test/image/upload/c_pad,w_1200,h_630,b_white/f_jpg,q_85/v123/mamihub/product.jpg', width: 1200, height: 630, type: 'image/jpeg' });
    const html = renderProductHtml(testShell, testProduct, 'https://app.example.test');
    expect(html).toContain('property="og:image:width" content="1200"');
    expect(html).toContain('property="og:image:height" content="630"');
    expect(html).toContain('property="og:image:type" content="image/jpeg"');
  });

  it('keeps existing transformations/signed URLs intact and does not invent their dimensions', () => {
    for (const source of ['https://res.cloudinary.com/test/image/upload/c_fill,w_600/v1/test.jpg', 'https://res.cloudinary.com/test/image/upload/s--signed--/v1/test.jpg', 'https://images.example.test/photo.jpg']) {
      expect(socialImage([source], 'https://app.example.test')).toEqual({ url: source });
    }
  });

  it('upgrades legacy Cloudinary HTTP uploads and excludes restricted or expiring delivery', () => {
    expect(socialImage([testProduct.images[0].replace('https:', 'http:')], 'https://app.example.test').url).toBe(socialImage(testProduct.images, 'https://app.example.test').url);
    for (const source of [
      'https://res.cloudinary.com/test/image/authenticated/v1/private.jpg',
      'https://res.cloudinary.com/test/image/private/v1/private.jpg',
      'https://res.cloudinary.com/test/image/upload/v1/photo.jpg?__cld_token__=expiring',
    ]) {
      expect(socialImage([source], 'https://app.example.test').url).toBe(`https://app.example.test${DEFAULT_SOCIAL_IMAGE}`);
    }
  });

  it('puts condition before the truncated summary and falls back for whitespace-only descriptions', () => {
    const html = renderProductHtml(testShell, { ...testProduct, conditionDescription: 'Như mới', description: 'bé '.repeat(500) }, 'https://app.example.test');
    expect(html).toContain('Tình trạng: Như mới');
    const empty = renderProductHtml(testShell, { ...testProduct, description: ' <p> </p> ' }, 'https://app.example.test');
    expect(empty).toContain('Khám phá đồ dùng mẹ và bé');
  });

  it('skips unsafe/empty URLs and declares the actual fallback PNG dimensions', () => {
    expect(socialImage([' ', 'javascript:alert(1)', 'data:image/png;base64,xx', 'http://insecure.test/image.jpg', 'https://secret:password@example.test/a.jpg', 'not-an-image', '//untrusted.test/image.jpg', '/\\untrusted.test/image.jpg'], 'https://app.example.test')).toEqual({ url: `https://app.example.test${DEFAULT_SOCIAL_IMAGE}`, type: 'image/png', width: 2000, height: 2000 });
    expect(socialImage(['/assets/photo.jpg'], 'https://app.example.test')).toEqual({ url: 'https://app.example.test/assets/photo.jpg' });
  });

  it('keeps image structured properties together before the next root property', () => {
    const html = renderProductHtml(testShell, testProduct, 'https://app.example.test');
    const imageBlock = html.slice(html.indexOf('property="og:image"'), html.indexOf('property="product:price:amount"'));
    expect(imageBlock).toContain('property="og:image:width"');
    expect(imageBlock).toContain('property="og:image:height"');
    expect(imageBlock).toContain('property="og:image:type"');
  });

  it('replaces static default sharing metadata instead of leaving competing tags in the head', () => {
    const defaults = '<meta content="Old title" property="og:title"><meta name="description" content="Old description"><meta name="twitter:image" content="old.jpg"><link href="https://old.test" rel="canonical">';
    const html = renderProductHtml(testShell.replace('</head>', `${defaults}</head>`), testProduct, 'https://app.example.test');
    expect(html.match(/property="og:title"/g)).toHaveLength(1);
    expect(html.match(/name="description"/g)).toHaveLength(1);
    expect(html.match(/name="twitter:image"/g)).toHaveLength(1);
    expect(html.match(/rel="canonical"/g)).toHaveLength(1);
    expect(html).not.toMatch(/Old title|Old description|old\.jpg|old\.test/);
  });
});
