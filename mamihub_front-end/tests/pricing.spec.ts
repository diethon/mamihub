import { test, expect, type Page } from '@playwright/test';
import { FREE_EXCHANGE_ENABLED } from '../src/lib/features';

const response = { status: 'AVAILABLE', source: 'AI', recommendedPrice: 430000, minPrice: 390000, maxPrice: 460000,
  sellerPrice: 550000, priceAssessment: 'HIGH', confidence: 'HIGH', similarListingCount: 18, reasons: ['Tình trạng sản phẩm còn tốt.'] };
const card = (page: Page) => page.getByRole('region', { name: 'Gợi ý giá MamiHub' });
const analyze = (page: Page) => card(page).getByRole('button', { name: 'Phân tích giá thị trường' });
async function fillPricing(page: Page) {
  await page.locator('#product-name').fill('Ghế ăn IKEA Antilop');
  await page.locator('#price-input').fill('550000');
  await page.locator('#original-price').fill('690000');
  await page.locator('#listing-brand').fill('IKEA');
  await page.locator('#listing-model').fill('ANTILOP');
  await page.locator('#listing-usage').selectOption('THREE_TO_SIX_MONTHS');
}
test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => sessionStorage.setItem('mamihub-session', JSON.stringify({ accessToken: 'mock-session', refreshToken: 'mock-refresh' })));
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (!path.startsWith('/api/')) { await route.continue(); return; }
    let body: unknown = [];
    if (path === '/api/users/me') body = { id: 'seller', name: 'Test seller', role: 'USER', joinedAt: '2026-01-01', location: 'Hà Nội' };
    else if (path === '/api/categories') body = [{ id: 'chairs', name: 'Ghế ăn', slug: 'ghe-an', listingCount: 18 }];
    else if (path === '/api/products' || path === '/api/users/me/products' || path === '/api/orders') body = { items: [], total: 0, page: 1, limit: 100 };
    else if (path === '/api/cart') body = { items: [], totals: { subtotal: 0, total: 0, shipping: 0 } };
    else if (path === '/api/chat/unread') body = { unreadCount: 0 };
    else if (path === '/api/products/pricing-suggestion') body = response;
    await route.fulfill({ json: body });
  });
  await page.goto('/listings/new');
  await expect(card(page)).toBeVisible();
});
async function mockListingLocations(page: Page) {
  await page.route('**/api/locations/provinces', route => route.fulfill({ json: [{ code: '01', name: 'Hà Nội' }, { code: '79', name: 'Hồ Chí Minh' }] }));
  await page.route('**/api/locations/provinces/01/wards', route => route.fulfill({ json: [{ code: '00004', provinceCode: '01', name: 'Ba Đình' }] }));
  await page.route('**/api/locations/provinces/79/wards', route => route.fulfill({ json: [{ code: '26734', provinceCode: '79', name: 'Bến Thành' }] }));
}

test('shows matched identity, source prices and original-price warning before applying a suggestion', async ({ page }, testInfo) => {
  await fillPricing(page);
  await page.locator('#original-price').fill('100000');
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: {
    ...response, source: 'BASELINE', confidence: 'LOW', similarListingCount: 3, marketSources: { internalCount: 0, externalCount: 3 },
    productIdentity: { name: 'ghế ăn ikea antilop', brand: 'ikea', model: 'antilop' },
    referenceProducts: [{ title: 'Ghế ăn IKEA ANTILOP', price: 690000, condition: 'NEW', sourceUrl: 'https://www.ikea.com/product/antilop/' }],
  } }));
  await analyze(page).click();
  await expect(card(page)).toContainText('Đang đối chiếu: ikea · antilop');
  await expect(card(page)).toContainText('Giá mua mới bạn nhập thấp hơn nhiều');
  await card(page).getByText('Xem nguồn giá đối chiếu', { exact: true }).click();
  await expect(card(page).getByRole('link', { name: 'Ghế ăn IKEA ANTILOP', exact: true })).toHaveAttribute('href', 'https://www.ikea.com/product/antilop/');
  await expect(card(page)).toContainText('690.000');
  await expect(page.locator('#price-input')).toHaveValue('550.000');
  await card(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('ai-pricing-evidence-desktop.png') });
  await page.setViewportSize({ width: 390, height: 844 });
  await card(page).scrollIntoViewIfNeeded();
  await page.screenshot({ path: testInfo.outputPath('ai-pricing-evidence-mobile.png') });
});

test('name-only matches show unknown-condition source prices without offering an unsupported suggested price', async ({ page }, testInfo) => {
  const name = 'Xe Ô Tô Điện Trẻ Em XGD-2023 Kèm Điều Khiển Từ Xa';
  await page.locator('#product-name').fill(name);
  await page.locator('#price-input').fill('3000000');
  await page.route('**/api/products/pricing-suggestion', async route => {
    expect(route.request().postDataJSON()).toMatchObject({ name, brand: null, model: null });
    await route.fulfill({ json: { status: 'INSUFFICIENT_DATA', source: 'BASELINE', confidence: 'LOW', sellerPrice: 3000000,
      similarListingCount: 0, marketSources: { internalCount: 0, externalCount: 0 }, reasons: [],
      productIdentity: { name, brand: null, model: 'xgd-2023' },
      matchedProducts: [{ title: 'Xe ô tô điện trẻ em Mec XGD-2023', price: 1736500, condition: 'UNKNOWN', sourceUrl: 'https://shop.example/xgd-2023' }],
    } });
  });
  await analyze(page).click();
  await expect(card(page)).toContainText('Đang đối chiếu: xgd-2023');
  await expect(card(page)).toContainText('Đã tìm thấy sản phẩm có tên/mã phù hợp');
  await expect(card(page)).toContainText('1.736.500đ · Chưa rõ mới/cũ');
  await expect(card(page)).toContainText('chưa được dùng để tính giá gợi ý');
  await expect(card(page).getByRole('link', { name: 'Xe ô tô điện trẻ em Mec XGD-2023' })).toHaveAttribute('href', 'https://shop.example/xgd-2023');
  await expect(card(page).getByRole('button', { name: /^Dùng giá/ })).toHaveCount(0);
  await expect(page.locator('#price-input')).toHaveValue('3.000.000');
  await page.setViewportSize({ width: 390, height: 844 });
  await card(page).scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('name-only-matched-products-mobile.png') });
});

test('explains a purchase-price estimate and deduplicates legacy SKU identity while showing excluded market sources', async ({ page }) => {
  await page.locator('#product-name').fill('Xe Ô Tô Điện Trẻ Em XGD-2023 Kèm Điều Khiển Từ Xa');
  await page.locator('#price-input').fill('3000000');
  await page.locator('#original-price').fill('1200000');
  await page.locator('#listing-brand').fill('XGD-2023');
  await page.locator('#listing-model').fill('XGD-2023');
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: {
    ...response, source: 'BASELINE', recommendedPrice: 741000, minPrice: 519000, maxPrice: 963000,
    sellerPrice: 3000000, confidence: 'LOW', similarListingCount: 0, pricingMethod: 'RULE_FALLBACK',
    marketSources: { internalCount: 0, externalCount: 0 },
    productIdentity: { name: 'Xe ô tô điện XGD-2023', brand: 'xgd-2023', model: 'xgd-2023' },
    matchedProducts: [{ title: 'Xe ô tô điện trẻ em Mec XGD-2023', price: 1736500, condition: 'UNKNOWN', sourceUrl: 'https://shop.example/xgd-2023' }],
  } }));
  await analyze(page).click();
  await expect(card(page).getByText('Đang đối chiếu: xgd-2023', { exact: true })).toBeVisible();
  await expect(card(page)).toContainText('ước tính từ giá mua mới 1.200.000đ');
  await expect(card(page)).toContainText('chưa phải giá được xác nhận từ thị trường');
  await expect(card(page)).toContainText('1.736.500đ · Chưa rõ mới/cũ');
  await expect(card(page)).toContainText('Nguồn đã dùng để tính giá: 0 tin MamiHub + 0 nguồn tham khảo thị trường');
  await expect(card(page).getByRole('button', { name: 'Dùng giá 741.000đ' })).toBeVisible();
  await expect(page.locator('#price-input')).toHaveValue('3.000.000');
});

test('shows matching pages even when the search excerpt contains no usable price', async ({ page }) => {
  await fillPricing(page);
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: {
    status: 'INSUFFICIENT_DATA', source: 'BASELINE', confidence: 'LOW', similarListingCount: 0, sellerPrice: 550000,
    marketSources: { internalCount: 0, externalCount: 0 }, reasons: [],
    matchedProducts: [{ title: 'Ghế ăn IKEA ANTILOP', price: null, condition: 'UNKNOWN', sourceUrl: 'https://shop.example/antilop' }],
  } }));
  await analyze(page).click();
  await expect(card(page)).toContainText('Đã tìm thấy sản phẩm có tên/mã phù hợp');
  await expect(card(page)).toContainText('Chưa lấy được giá rõ ràng');
  await expect(card(page).getByRole('link', { name: 'Ghế ăn IKEA ANTILOP' })).toHaveAttribute('href', 'https://shop.example/antilop');
  await expect(card(page)).not.toContainText('0đ');
  await expect(card(page).getByRole('button', { name: /^Dùng giá/ })).toHaveCount(0);
});

test('explicit reanalysis requests fresh market data instead of reusing the earlier no-price result', async ({ page }) => {
  await fillPricing(page);
  let calls = 0;
  await page.route('**/api/products/pricing-suggestion', async route => {
    expect(route.request().postDataJSON()).toMatchObject({ refreshMarket: true });
    calls++;
    await route.fulfill({ json: calls === 1 ? { status: 'INSUFFICIENT_DATA', source: 'BASELINE', confidence: 'LOW',
      sellerPrice: 550000, similarListingCount: 0, reasons: [], matchedProducts: [{ title: 'Ghế ăn IKEA ANTILOP',
        price: null, condition: 'UNKNOWN', sourceUrl: 'https://shop.example/antilop' }] } : response });
  });
  await analyze(page).click();
  await expect(card(page)).toContainText('Chưa lấy được giá rõ ràng');
  await analyze(page).click();
  await expect(card(page).getByRole('button', { name: 'Dùng giá 430.000đ' })).toBeVisible();
  expect(calls).toBe(2);
  await expect(page.locator('#price-input')).toHaveValue('550.000');
});

test('only coarse listing area survives reload; street stays in the current form', async ({ page }) => {
  await mockListingLocations(page);
  await page.reload();
  await page.getByLabel('Tỉnh / Thành phố', { exact: true }).selectOption('01');
  await page.getByLabel('Phường / Xã', { exact: true }).selectOption('00004');
  await page.locator('#listing-address-line').fill('Số 12 Nguyễn Trãi');
  await expect(page.locator('#listing-address-line')).toHaveValue('Số 12 Nguyễn Trãi');
  await expect.poll(() => page.evaluate(() => JSON.parse(localStorage.getItem('mamihub-listing-address:v1:seller') ?? 'null'))).toEqual({ provinceCode: '01', wardCode: '00004' });
  await page.goto('/listings/new?listingType=FREE_EXCHANGE');
  await expect(page.getByLabel('Tỉnh / Thành phố', { exact: true })).toHaveValue('01');
  await expect(page.getByLabel('Phường / Xã', { exact: true })).toHaveValue('00004');
  await expect(page.locator('#listing-address-line')).toHaveValue('');
  await expect(page.locator('#preview-location')).toContainText('Ba Đình, Hà Nội');
  await page.getByLabel('Tỉnh / Thành phố', { exact: true }).selectOption('79');
  await expect(page.getByLabel('Phường / Xã', { exact: true })).toHaveValue('');
  await page.getByLabel('Phường / Xã', { exact: true }).selectOption('26734');
  await page.locator('#listing-address-line').fill('Số 20 Lê Lợi');
  await page.reload();
  await expect(page.locator('#listing-address-line')).toHaveValue('');
  await expect(page.getByLabel('Phường / Xã', { exact: true })).toHaveValue('26734');
});

test('listing address falls back to saved default and tolerates invalid remembered JSON', async ({ page }) => {
  await mockListingLocations(page);
  await page.evaluate(() => localStorage.setItem('mamihub-listing-address:v1:seller', '{broken'));
  await page.route('**/api/addresses', route => route.fulfill({ json: [{ id: 'home', userId: 'seller', isDefault: true, provinceCode: '01', wardCode: '00004', addressLine: 'Số 9 Phan Đình Phùng' }] }));
  await page.reload();
  await expect(page.locator('#listing-address-line')).toHaveValue('Số 9 Phan Đình Phùng');
  await expect(page.getByLabel('Phường / Xã', { exact: true })).toHaveValue('00004');
});

test('listing address does not leak to another account', async ({ page }) => {
  await mockListingLocations(page);
  await page.evaluate(() => localStorage.setItem('mamihub-listing-address:v1:seller', JSON.stringify({ provinceCode: '01', wardCode: '00004', addressLine: 'Địa chỉ riêng của người bán' })));
  await page.route('**/api/users/me', route => route.fulfill({ json: { id: 'other-account', name: 'Another user', role: 'USER', joinedAt: '2026-01-01' } }));
  await page.reload();
  await expect(card(page)).toBeVisible();
  await expect(page.locator('#listing-address-line')).toHaveValue('');
  await expect(page.getByLabel('Tỉnh / Thành phố', { exact: true })).toHaveValue('');
});

test('late default address never overwrites seller input', async ({ page }) => {
  await mockListingLocations(page);
  let release: (() => void) | undefined;
  const pending = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/addresses', async route => {
    await pending;
    await route.fulfill({ json: [{ id: 'home', userId: 'seller', isDefault: true, provinceCode: '79', wardCode: '26734', addressLine: 'Địa chỉ mặc định' }] });
  });
  await page.reload();
  await page.locator('#listing-address-line').fill('Địa chỉ đang nhập');
  const loaded = page.waitForResponse('**/api/addresses');
  release?.();
  await loaded;
  await expect(page.locator('#listing-address-line')).toHaveValue('Địa chỉ đang nhập');
  await expect(page.getByLabel('Tỉnh / Thành phố', { exact: true })).toHaveValue('');
});

test('requires minimum fields, never requests on keystrokes, and hides for giveaway', async ({ page }) => {
  let calls = 0;
  page.on('request', request => { if (request.url().endsWith('/pricing-suggestion')) calls++; });
  await expect(analyze(page)).toBeDisabled();
  await page.locator('#product-name').fill('Ghế ăn cho bé');
  await expect(analyze(page)).toBeDisabled();
  await page.locator('#price-input').fill('550000');
  await expect(analyze(page)).toBeEnabled();
  expect(calls).toBe(0);
  if (FREE_EXCHANGE_ENABLED) {
    await page.getByLabel('Loại tin đăng', { exact: true }).selectOption('FREE_EXCHANGE');
    await expect(card(page)).toHaveCount(0);
  } else {
    await expect(page.getByLabel('Loại tin đăng', { exact: true }).locator('option[value="FREE_EXCHANGE"]')).toHaveCount(0);
  }
  expect(calls).toBe(0);
});

test('messaging is absent from marketplace/cart/checkout and makes no background requests', async ({ page, browser }) => {
  const chatRequests: string[] = [];
  const sockets: string[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/chat/')) chatRequests.push(request.url()); });
  page.on('websocket', socket => sockets.push(socket.url()));
  const product = { id: 'no-chat', slug: 'no-chat', sellerId: 'other-seller', status: 'ACTIVE', listingType: 'SALE', stock: 1,
    name: 'Ghế ăn IKEA ANTILOP', description: 'Ghế ăn còn tốt và đã vệ sinh sạch.', categoryId: 'chairs', condition: 'GOOD', conditionDescription: 'Còn tốt',
    price: 550000, originalPrice: 690000, images: [], imageAlt: 'Ghế ăn', location: 'Hà Nội', ageRangeMonths: { min: 6, max: 12 }, allowCod: true, allowInspection: true,
    createdAt: '2026-01-01T00:00:00.000Z', seller: { id: 'other-seller', name: 'Người bán', role: 'USER', joinedAt: '2026-01-01', location: 'Hà Nội' } };
  await page.route('**/api/products/no-chat', route => route.fulfill({ json: product }));
  await page.route('**/api/products?*', route => route.fulfill({ json: { items: [product], total: 1, page: 1, limit: 100 } }));
  const totals = { subtotal: 550000, shipping: 30000, shippingDiscount: 0, voucherDiscount: 0, total: 580000, savings: 0 };
  await page.route('**/api/cart', route => route.fulfill({ json: { items: [{ productId: product.id, quantity: 1, product }], totals } }));
  await page.route('**/api/cart/quote', route => route.fulfill({ json: totals }));
  await page.route('**/api/cart/items/no-chat', route => route.fulfill({ json: { productId: product.id, quantity: 1 } }));
  await page.route('**/api/addresses', route => route.fulfill({ json: [{ id: 'address', userId: 'seller', recipientName: 'Fixture buyer', phone: '0900000000', address: 'Fixture address', label: 'Nhà', instructions: '', isDefault: true, quietHours: { startHour: 13, endHour: 15 } }] }));
  for (const url of ['/', '/profile', '/products', '/cart', '/checkout', '/explore', '/exchanges', '/products/no-chat']) {
    await page.goto(url);
    await expect(page.locator('.mamihub-header')).toBeVisible();
    await expect(page.locator('a[href^="/messages"]')).toHaveCount(0);
    await expect(page.locator('[data-demo-action="chat"]')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /Nhắn|Chat/i })).toHaveCount(0);
    await expect(page.getByRole('link', { name: /Nhắn|Chat/i })).toHaveCount(0);
  }
  await expect(page.locator('#buy-now-btn')).toBeEnabled();
  await page.locator('#buy-now-btn').click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByRole('heading', { name: /Kiện 1/ })).toBeVisible();
  await expect(page.locator('[data-demo-action="chat"]')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /Nhắn|Chat/i })).toHaveCount(0);
  // /explore is a legacy alias for /products, not a mounted GuestExplorePage.
  const guest = await browser.newContext({ baseURL: new URL(page.url()).origin });
  try {
    const guestPage = await guest.newPage();
    guestPage.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/chat/')) chatRequests.push(request.url()); });
    guestPage.on('websocket', socket => sockets.push(socket.url()));
    await guestPage.route('**/api/**', route => route.fulfill({ json: new URL(route.request().url()).pathname === '/api/categories' ? [] : { items: [], total: 0, page: 1, limit: 100 } }));
    await guestPage.goto('/explore');
    await expect(guestPage).toHaveURL(/\/products$/);
    await expect(guestPage.locator('[data-demo-action="chat"]')).toHaveCount(0);
    await expect(guestPage.getByRole('button', { name: /Nhắn|Chat/i })).toHaveCount(0);
    await expect(guestPage.getByRole('link', { name: /Nhắn|Chat/i })).toHaveCount(0);
  } finally { await guest.close(); }
  for (const url of ['/messages', '/messages/legacy']) {
    await page.goto(url);
    await expect(page.getByRole('heading', { name: 'Không tìm thấy trang' })).toBeVisible();
  }
  expect(chatRequests).toEqual([]);
  expect(sockets.filter(url => url.includes('/chat') || url.includes('socket.io'))).toEqual([]);
});

test('sale quantity defaults to one, validates bounds and stays separate from free exchange', async ({ page }, testInfo) => {
  const quantity = page.getByLabel('Số lượng có sẵn');
  await expect(quantity).toHaveValue('1');
  await quantity.fill('2');
  await expect(page.locator('#preview-stock')).toHaveText('Số lượng có sẵn: 2 sản phẩm');
  for (const [value, message] of [['0', 'Số lượng tối thiểu là 1.'], ['2.5', 'Số lượng phải là số nguyên.'], ['1000', 'Số lượng tối đa là 999.'], ['', 'Nhập số lượng hợp lệ.']]) {
    await quantity.fill(value);
    await expect(page.locator('#listing-stock-error')).toHaveText(message);
    await expect(quantity).toHaveAttribute('aria-invalid', 'true');
  }
  await quantity.fill('2');
  await expect(page.locator('#listing-stock-error')).toHaveCount(0);
  await page.setViewportSize({ width: 390, height: 844 });
  await quantity.scrollIntoViewIfNeeded();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('listing-stock-mobile.png') });
  if (!FREE_EXCHANGE_ENABLED) return;
  await quantity.fill('0');
  await page.getByLabel('Loại tin đăng', { exact: true }).selectOption('FREE_EXCHANGE');
  await expect(quantity).toHaveCount(0);
  await expect(page.locator('#preview-stock')).toHaveCount(0);
  await page.getByLabel('Loại tin đăng', { exact: true }).selectOption('SALE');
  await expect(quantity).toHaveValue('1');
  await expect(page.locator('#listing-stock-error')).toHaveCount(0);
});

test('AI outage does not block publishing a valid sale listing with its entered price and stock', async ({ page }) => {
  const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aYOcAAAAASUVORK5CYII=';
  await page.route('**/api/locations/provinces', route => route.fulfill({ json: [{ code: '01', name: 'Hà Nội' }] }));
  await page.route('**/api/locations/provinces/01/wards', route => route.fulfill({ json: [{ code: '00004', provinceCode: '01', name: 'Ba Đình' }] }));
  await page.route('**/api/uploads/images', route => route.fulfill({ json: [{ id: 'owned-upload', url: image }] }));
  await page.reload();
  await fillPricing(page);
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ status: 503, json: { message: 'Unavailable' } }));
  await analyze(page).click();
  await expect(card(page).getByRole('alert')).toContainText('Bạn vẫn có thể đăng sản phẩm');
  await page.locator('#product-desc').fill('Ghế ăn còn tốt và đã vệ sinh sạch.');
  await page.getByLabel('Số lượng có sẵn').fill('3');
  await page.getByLabel('Tỉnh / Thành phố', { exact: true }).selectOption('01');
  await page.getByLabel('Phường / Xã', { exact: true }).selectOption('00004');
  await page.locator('#listing-photo').setInputFiles({ name: 'chair.png', mimeType: 'image/png', buffer: Buffer.from(image.split(',')[1], 'base64') });
  await expect(page.getByRole('button', { name: 'Xóa ảnh', exact: true })).toBeVisible();
  let written: Record<string, unknown> | undefined;
  await page.route('**/api/products', async route => {
    written = route.request().postDataJSON() as Record<string, unknown>;
    await route.fulfill({ json: { ...written, id: 'new-listing', slug: 'new-listing', sellerId: 'seller', images: [image], uploads: [{ id: 'owned-upload', url: image }] } });
  });
  await page.locator('#btn-submit').click();
  await expect(page).toHaveURL(/\/profile$/);
  expect(written).toMatchObject({ stock: 3, price: 550000, status: 'PENDING', listingType: 'SALE' });
});

for (const stock of [1, 2, 0]) {
  test(`product detail displays real remaining stock ${stock}`, async ({ page }, testInfo) => {
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    const product = { id: 'stock-item', slug: 'stock-item', sellerId: 'other-seller', status: stock ? 'ACTIVE' : 'SOLD', listingType: 'SALE', stock,
      name: 'Ghế ăn dặm IKEA ANTILOP', description: 'Ghế ăn còn tốt và đã vệ sinh sạch.', categoryId: 'chairs', condition: 'GOOD', conditionDescription: 'Còn tốt',
      price: 550000, originalPrice: 690000, images: [], imageAlt: 'Ghế ăn', location: 'Hà Nội', ageRangeMonths: { min: 6, max: 12 }, allowCod: true, allowInspection: true,
      createdAt: '2026-01-01T00:00:00.000Z', seller: { id: 'other-seller', name: 'Người bán thử nghiệm', role: 'USER', joinedAt: '2026-01-01', location: 'Hà Nội' } };
    await page.route('**/api/products/stock-item', route => route.fulfill({ json: product }));
    await page.goto('/products/stock-item');
    await expect(page.locator('#product-stock')).toHaveText(stock ? `Còn ${stock} sản phẩm` : 'Đã hết hàng');
    if (!stock) await expect(page.locator('#buy-now-btn')).toBeDisabled();
    if (stock === 2) {
      await page.setViewportSize({ width: 390, height: 844 });
      await page.locator('#product-stock').scrollIntoViewIfNeeded();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath('detail-stock-mobile.png') });
    }
    expect(errors).toEqual([]);
  });
}
test('shows local loading, sends numeric price and applies only on explicit click', async ({ page }) => {
  await fillPricing(page);
  let release: () => void = () => {};
  const pending = new Promise<void>(resolve => { release = resolve; });
  let payload: Record<string, unknown> | undefined;
  await page.route('**/api/products/pricing-suggestion', async route => {
    payload = route.request().postDataJSON() as Record<string, unknown>;
    await pending;
    await route.fulfill({ json: response });
  });
  try {
    await analyze(page).click();
    await expect(card(page).getByText('MamiHub đang phân tích giá...')).toBeVisible();
    await expect(page.locator('#product-name')).toBeEnabled();
    await expect(page.locator('#btn-submit')).toBeEnabled();
  } finally { release(); }
  await expect(card(page).getByText('Phân tích bởi MamiHub AI', { exact: true })).toBeVisible();
  expect(payload).toMatchObject({ sellerPrice: 550000, originalPrice: 690000, listingType: 'SALE', name: 'Ghế ăn IKEA Antilop', usageDuration: 'THREE_TO_SIX_MONTHS' });
  expect(payload).not.toHaveProperty('images');
  expect(payload).not.toHaveProperty('userId');
  await expect(page.locator('#price-input')).toHaveValue('550.000');
  await expect(card(page)).toContainText('390.000đ – 460.000đ');
  await expect(card(page)).toContainText('18 sản phẩm tương tự · Độ tin cậy: Cao');
  await expect(card(page)).toContainText('Giá bạn nhập hơi cao so với mức tham khảo hiện có.');
  await card(page).getByRole('button', { name: 'Dùng giá 430.000đ' }).click();
  await expect(page.locator('#price-input')).toHaveValue('430.000');
  await expect(page.locator('#price-input')).toHaveAttribute('aria-invalid', 'false');
  await expect(page.locator('#savings-percent')).toHaveText('Tiết kiệm 38%');
  await expect(page.locator('#preview-price')).toContainText('430.000');
});
test('labels baseline transparently and invalidates results when fields change', async ({ page }) => {
  await fillPricing(page);
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: { ...response, source: 'BASELINE', confidence: 'LOW', priceAssessment: 'FAIR' } }));
  await analyze(page).click();
  await expect(card(page)).toContainText('Gợi ý ước tính');
  await expect(card(page)).toContainText('Độ tin cậy: Thấp');
  await expect(card(page)).toContainText('Giá bạn nhập nằm trong khoảng tham khảo hiện có, nhưng dữ liệu chưa đủ để kết luận chắc chắn.');
  await page.locator('#listing-model').fill('Khác');
  await expect(card(page).getByRole('button', { name: 'Dùng giá 430.000đ' })).toHaveCount(0);
  await expect(card(page)).toContainText('Thông tin đã thay đổi.');
});

test('renders sparse evidence cautiously in Vietnamese even when legacy AI text is English', async ({ page }, testInfo) => {
  await fillPricing(page);
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: {
    ...response, confidence: 'LOW', similarListingCount: 4, marketSources: { internalCount: 1, externalCount: 3 },
    summary: 'Significantly overpriced.', warnings: ['Low confidence'],
    reasons: ['Seller price exceeds market median.', 'External retail prices inflated averages.'],
    reasonCodes: ['SOURCE_COUNTS', 'RETAIL_ADJUSTED', 'SPARSE_INTERNAL', 'CONDITION_USAGE'],
    marketDetails: { newCount: 3, usedCount: 0, unknownCount: 0, independentSources: 4 },
  } }));
  await analyze(page).click();
  await expect(card(page)).toContainText('4 sản phẩm tương tự · Độ tin cậy: Thấp');
  await expect(card(page)).toContainText('1 tin MamiHub + 3 nguồn tham khảo thị trường');
  await expect(card(page)).toContainText('cần thêm dữ liệu để đánh giá chính xác hơn');
  await expect(card(page)).toContainText('Dữ liệu hiện tại còn hạn chế, vì vậy mức giá đề xuất chỉ mang tính tham khảo.');
  await expect(card(page)).not.toContainText('Các nguồn giá sản phẩm mới đã được điều chỉnh');
  await expect(card(page)).not.toContainText(/Seller|market median|overpriced|Low confidence|retail prices|quá đắt|cao đáng kể/);
  await expect(page.locator('#price-input')).toHaveValue('550.000');
  await expect(page.locator('#btn-submit')).toBeEnabled();
  await page.setViewportSize({ width: 390, height: 1100 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await card(page).scrollIntoViewIfNeeded();
  await card(page).screenshot({ path: testInfo.outputPath('pricing-limited-mobile.png') });
});
test('shows insufficient data and transport error without breaking the form', async ({ page }) => {
  await fillPricing(page);
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: { status: 'INSUFFICIENT_DATA', source: 'BASELINE', confidence: 'LOW', sellerPrice: 550000, similarListingCount: 0, reasons: [] } }));
  await analyze(page).click();
  await expect(card(page)).toContainText('Chưa đủ dữ liệu để đưa ra mức giá đáng tin cậy.');
  await expect(page.locator('#btn-submit')).toBeEnabled();
  await page.unroute('**/api/products/pricing-suggestion');
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ status: 503, json: { message: 'Unavailable' } }));
  await analyze(page).click();
  await expect(card(page).getByRole('alert')).toContainText('Bạn vẫn có thể đăng sản phẩm');
  await expect(page.locator('#price-input')).toHaveValue('550.000');
  await expect(page.locator('#btn-submit')).toBeEnabled();
});

test('completed search with unknown condition explains insufficient data instead of timeout', async ({ page }) => {
  await fillPricing(page);
  const reason = 'Nguồn giá tìm được chưa rõ tình trạng mới hay cũ, nên chưa thể dùng để định giá sản phẩm của bạn.';
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: {
    status: 'INSUFFICIENT_DATA', source: 'BASELINE', confidence: 'LOW', sellerPrice: 550000, similarListingCount: 0,
    marketSearchAttempted: true, marketSearchSuccess: true, reasons: [reason, 'Unknown condition, timeout, model guessed price'],
  } }));
  await analyze(page).click();
  await expect(card(page)).toContainText(reason);
  await expect(card(page)).toContainText('giá mua mới và thời gian sử dụng');
  await expect(card(page)).not.toContainText('thời gian chờ');
  await expect(card(page)).not.toContainText('timeout');
  await expect(card(page)).not.toContainText('model guessed');
  await expect(card(page).getByRole('button', { name: /Dùng giá/ })).toHaveCount(0);
  await expect(page.locator('#price-input')).toHaveValue('550.000');
});
test('renders LOW assessment and fits mobile width', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fillPricing(page);
  await page.locator('#price-input').fill('350000');
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: { ...response, sellerPrice: 350000, priceAssessment: 'LOW' } }));
  await analyze(page).click();
  await expect(card(page)).toContainText('Giá bạn nhập đang thấp hơn mức tham khảo của các sản phẩm tương tự được tìm thấy.');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await card(page).scrollIntoViewIfNeeded();
  const screenshot = testInfo.outputPath('pricing-mobile.png');
  await card(page).screenshot({ path: screenshot });
  await testInfo.attach('Pricing card mobile', { path: screenshot, contentType: 'image/png' });
});

test('condition and age choices derive highlight/check from the current form value', async ({ page }, testInfo) => {
  await fillPricing(page);
  const conditions = page.locator('#condition-group');
  const preview = page.getByRole('complementary', { name: 'Xem trước tin đăng' });
  const labelByValue = { NEW: 'Mới 100%', LIKE_NEW: 'Như mới', GOOD: 'Còn tốt', USED: 'Đã sử dụng' };
  for (const value of ['NEW', 'LIKE_NEW', 'GOOD', 'USED'] as const) {
    const choice = conditions.locator(`[data-condition="${value}"]`);
    await choice.click();
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
    await expect(choice).toHaveClass(/bg-secondary-container/);
    await expect(conditions.locator('[aria-pressed="true"]')).toHaveCount(1);
    await expect(conditions.locator('.lucide-check')).toHaveCount(1);
    await expect(preview.locator('#preview-condition-badge')).toContainText(labelByValue[value]);
    const request = page.waitForRequest('**/api/products/pricing-suggestion');
    await analyze(page).click();
    expect((await request).postDataJSON()).toMatchObject({ condition: value });
    await expect(card(page).getByRole('button', { name: 'Dùng giá 430.000đ' })).toBeVisible();
  }
  await page.locator('#listing-usage').selectOption('SIX_TO_TWELVE_MONTHS');
  const ages = page.locator('#age-recommendation-group');
  for (const label of ['0–3 tháng', '6–12 tháng', '3–6 tháng']) {
    const choice = ages.getByRole('button', { name: label, exact: true });
    await choice.click();
    await expect(choice).toHaveAttribute('aria-pressed', 'true');
    await expect(ages.locator('[aria-pressed="true"]')).toHaveCount(1);
    await expect(preview.locator('#preview-condition-badge')).toContainText(label);
    await expect(page.locator('#listing-usage')).toHaveValue('SIX_TO_TWELVE_MONTHS');
    await expect(preview.locator('#preview-usage')).toContainText('6–12 tháng');
  }
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await conditions.screenshot({ path: testInfo.outputPath('condition-choices-mobile.png') });
});

test('defect radio label clicks send real null/false/true and clear obsolete defect text', async ({ page }) => {
  await fillPricing(page);
  await expect(page.locator('#listing-defects-unknown')).toBeChecked();
  for (const [id, expected] of [['unknown', null], ['no', false], ['yes', true], ['no', false]] as const) {
    const label = page.locator(`label[for="listing-defects-${id}"]`);
    await label.click();
    await expect(label).toHaveAttribute('data-selected', 'true');
    await expect(page.locator(`input[name="hasDefects"]:checked`)).toHaveCount(1);
    if (expected === true) {
      await expect(page.locator('#listing-defects')).toBeVisible();
      await page.locator('#listing-defects').fill('Trầy nhẹ ở chân ghế');
      await expect(page.locator('#preview-defects')).toContainText('Trầy nhẹ');
    } else await expect(page.locator('#listing-defects')).toHaveCount(0);
    const request = page.waitForRequest('**/api/products/pricing-suggestion');
    await analyze(page).click();
    expect((await request).postDataJSON()).toMatchObject({ hasDefects: expected, defectDescription: expected ? 'Trầy nhẹ ở chân ghế' : null });
    await expect(card(page).getByRole('button', { name: 'Dùng giá 430.000đ' })).toBeVisible();
  }
  await page.locator('label[for="listing-defects-yes"]').click();
  await expect(page.locator('#listing-defects')).toHaveValue('');
});

test('saved draft reload restores selected controls and persists usage separately from baby age', async ({ page }) => {
  await page.evaluate(() => localStorage.setItem('mamihub-listing-address:v1:seller', JSON.stringify({ provinceCode: '79', wardCode: '26734', addressLine: 'Địa chỉ khác của lần trước' })));
  const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aYOcAAAAASUVORK5CYII=';
  let saved = { id: 'draft', slug: 'draft', sellerId: 'seller', status: 'DRAFT', listingType: 'SALE',
    name: 'Ghế ăn IKEA Antilop', description: 'Ghế ăn còn tốt và đã vệ sinh sạch.\n• Còn hộp gốc', categoryId: 'chairs', condition: 'USED', conditionDescription: 'Đã sử dụng',
    brand: 'IKEA', model: 'ANTILOP', price: 550000, originalPrice: 690000, stock: 2, usageDuration: 'OVER_TWO_YEARS', hasDefects: true,
    defectDescription: 'Trầy chân ghế', images: [image], uploads: [{ id: 'owned-upload', url: image }], imageAlt: 'Ghế ăn',
    location: 'Hà Nội', provinceCode: '01', wardCode: '00004', ageRangeMonths: { min: 6, max: 12 }, createdAt: '2026-01-01T00:00:00.000Z' };
  await page.route('**/api/users/me/products?*', route => route.fulfill({ json: { items: [saved], total: 1, page: 1, limit: 100 } }));
  await page.route('**/api/locations/provinces', route => route.fulfill({ json: [{ code: '01', name: 'Hà Nội' }] }));
  await page.route('**/api/locations/provinces/01/wards', route => route.fulfill({ json: [{ code: '00004', provinceCode: '01', name: 'Ba Đình' }] }));
  let written: Record<string, unknown> | undefined;
  await page.route('**/api/products/draft', async route => {
    written = route.request().postDataJSON() as Record<string, unknown>;
    saved = { ...saved, ...written, ageRangeMonths: { min: Number(written.ageMin), max: Number(written.ageMax) } };
    await route.fulfill({ json: saved });
  });
  await page.goto('/listings/new?edit=draft');
  await expect(page.getByLabel('Tỉnh / Thành phố', { exact: true })).toHaveValue('01');
  await expect(page.getByLabel('Phường / Xã', { exact: true })).toHaveValue('00004');
  await expect(page.locator('#listing-address-line')).toHaveValue('');
  const description = page.getByRole('region', { name: 'Mô tả chi tiết sản phẩm', exact: true });
  await expect(description.getByRole('button', { name: 'Còn hộp gốc', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await description.getByRole('button', { name: 'Đầy đủ phụ kiện', exact: true }).click();
  await expect(page.locator('[data-condition="USED"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#listing-usage')).toHaveValue('OVER_TWO_YEARS');
  await expect(page.getByLabel('Số lượng có sẵn')).toHaveValue('2');
  await page.getByLabel('Số lượng có sẵn').fill('5');
  await expect(page.locator('#preview-stock')).toHaveText('Số lượng có sẵn: 5 sản phẩm');
  await expect(page.locator('#listing-defects-yes')).toBeChecked();
  await page.locator('[data-condition="GOOD"]').click();
  await page.locator('#listing-usage').selectOption('SIX_TO_TWELVE_MONTHS');
  await page.locator('#age-recommendation-group').getByRole('button', { name: '3–6 tháng', exact: true }).click();
  await page.locator('label[for="listing-defects-no"]').click();
  const pricing = page.waitForRequest('**/api/products/pricing-suggestion');
  await analyze(page).click();
  expect((await pricing).postDataJSON()).toMatchObject({ condition: 'GOOD', usageDuration: 'SIX_TO_TWELVE_MONTHS', hasDefects: false });
  await page.getByRole('button', { name: 'Lưu bản nháp', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
  expect(written).toMatchObject({ stock: 5, expectedStock: 2, condition: 'GOOD', usageDuration: 'SIX_TO_TWELVE_MONTHS', hasDefects: false, defectDescription: null, ageMin: 3, ageMax: 6,
    description: 'Ghế ăn còn tốt và đã vệ sinh sạch.\n• Còn hộp gốc\n• Đầy đủ phụ kiện' });
  await page.goto('/listings/new?edit=draft');
  await page.reload();
  await expect(page.locator('#product-desc')).toHaveValue('Ghế ăn còn tốt và đã vệ sinh sạch.\n• Còn hộp gốc\n• Đầy đủ phụ kiện');
  await expect(description.getByRole('button', { name: 'Đầy đủ phụ kiện', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await description.getByRole('button', { name: 'Còn hộp gốc', exact: true }).click();
  await expect(page.locator('#product-desc')).toHaveValue('Ghế ăn còn tốt và đã vệ sinh sạch.\n• Còn hộp gốc\n• Đầy đủ phụ kiện');
  await expect(page.locator('[data-condition="GOOD"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#condition-group [aria-pressed="true"]')).toHaveCount(1);
  await expect(page.locator('#listing-usage')).toHaveValue('SIX_TO_TWELVE_MONTHS');
  await expect(page.getByLabel('Số lượng có sẵn')).toHaveValue('5');
  await expect(page.locator('#listing-defects-no')).toBeChecked();
  await expect(page.locator('#age-recommendation-group').getByRole('button', { name: '3–6 tháng', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#recommended-age-min').fill('24');
  await page.locator('#recommended-age-max').fill('60');
  await page.getByRole('button', { name: 'Lưu bản nháp', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
  expect(written).toMatchObject({ ageMin: 24, ageMax: 60, usageDuration: 'SIX_TO_TWELVE_MONTHS' });
  await page.goto('/listings/new?edit=draft');
  await page.reload();
  await expect(page.locator('#recommended-age-min')).toHaveValue('24');
  await expect(page.locator('#recommended-age-max')).toHaveValue('60');
  await expect(page.locator('#listing-usage')).toHaveValue('SIX_TO_TWELVE_MONTHS');
  await expect(page.locator('#age-recommendation-group [aria-pressed="true"]')).toHaveCount(0);
});

test('description chips toggle managed bullets, synchronize preview and preserve manual edits', async ({ page }) => {
  const section = page.getByRole('region', { name: 'Mô tả chi tiết sản phẩm', exact: true });
  const textarea = page.locator('#product-desc');
  const box = section.getByRole('button', { name: 'Còn hộp gốc', exact: true });
  const accessories = section.getByRole('button', { name: 'Đầy đủ phụ kiện', exact: true });
  const text = 'Bé sử dụng khoảng 5 tháng, sản phẩm còn tốt.';
  await textarea.fill(text);
  await box.focus();
  await page.keyboard.press('Enter');
  await expect(box).toHaveAttribute('aria-pressed', 'true');
  await expect(textarea).toHaveValue(`${text}\n• Còn hộp gốc`);
  await expect(page.locator('#preview-desc')).toContainText('Còn hộp gốc');
  await accessories.click();
  await box.click();
  await expect(box).toHaveAttribute('aria-pressed', 'false');
  await expect(textarea).toHaveValue(`${text}\n• Đầy đủ phụ kiện`);
  await accessories.click();
  await expect(textarea).toHaveValue(text);
  await box.click();
  await textarea.fill(`${text}\n• Còn hộp gốc nhưng hộp hơi móp`);
  await expect(box).toHaveAttribute('aria-pressed', 'false');
  await box.click();
  await box.click();
  await expect(textarea).toHaveValue(`${text}\n• Còn hộp gốc nhưng hộp hơi móp`);
  await textarea.fill(`${text}\n• Còn hộp gốc`);
  await expect(box).toHaveAttribute('aria-pressed', 'true');
  await box.click();
  await expect(textarea).toHaveValue(`${text}\n• Còn hộp gốc`);
  await expect(section.getByRole('status')).toContainText('bạn đã nhập hoặc chỉnh sửa');
  await textarea.fill(text);
  await expect(box).toHaveAttribute('aria-pressed', 'false');
  await expect(section).not.toContainText('Đã thêm');
  await expect(section.getByRole('button', { name: /UV|Chính hãng/ })).toHaveCount(0);
});

test('description and pricing card wrap at requested widths, expose confidence on keyboard/click', async ({ page }, testInfo) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await fillPricing(page);
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: { ...response, source: 'BASELINE', confidence: 'HIGH', similarListingCount: 1,
    marketSources: { internalCount: 0, externalCount: 1 }, reasonCodes: ['SOURCE_COUNTS', 'CONDITION_USAGE'] } }));
  await analyze(page).click();
  await expect(card(page)).toContainText('Độ tin cậy: Thấp');
  await expect(card(page)).toContainText('Hiện MamiHub mới tìm được 1 giá tham khảo phù hợp');
  await expect(card(page)).toContainText('Vì sao MamiHub đề xuất mức giá này?');
  const explanation = card(page).locator('summary');
  await explanation.focus();
  await explanation.press('Enter');
  await expect(card(page).getByText(/Sản phẩm được bạn khai báo ở tình trạng/)).toBeVisible();
  await explanation.press('Enter');
  const info = card(page).getByRole('button', { name: 'Giải thích độ tin cậy' });
  await info.focus();
  await expect(page.getByRole('tooltip')).toContainText('Dữ liệu ít, mức giá chỉ là ước tính sơ bộ.');
  await page.keyboard.press('Escape');
  await info.click();
  await expect(page.getByRole('tooltip')).toBeVisible();
  const section = page.getByRole('region', { name: 'Mô tả chi tiết sản phẩm', exact: true });
  await section.getByRole('button', { name: 'Còn hộp gốc', exact: true }).click();
  for (const width of [375, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 1000 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await section.scrollIntoViewIfNeeded();
    await section.screenshot({ path: testInfo.outputPath(`description-${width}.png`) });
    await card(page).evaluate(element => { element.scrollIntoView({ block: 'start' }); window.scrollBy(0, -200); });
    await card(page).screenshot({ path: testInfo.outputPath(`pricing-${width}.png`) });
  }
  expect(errors).toEqual([]);
});

test('supports older/custom baby ages, synchronizes preview and rejects invalid bounds without changing usage', async ({ page }) => {
  await fillPricing(page);
  const ages = page.locator('#age-recommendation-group');
  await ages.getByRole('button', { name: '6–12 tuổi', exact: true }).click();
  await expect(page.locator('#recommended-age-min')).toHaveValue('72');
  await expect(page.locator('#recommended-age-max')).toHaveValue('144');
  await expect(ages.getByRole('button', { name: '6–12 tuổi', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#recommended-age-min').fill('24');
  await page.locator('#recommended-age-max').fill('60');
  await expect(ages.locator('[aria-pressed="true"]')).toHaveCount(0);
  await expect(page.getByText('Phù hợp: 2–5 tuổi', { exact: true })).toBeVisible();
  await expect(page.locator('#preview-condition-badge')).toContainText('2–5 tuổi');
  await expect(page.locator('#listing-usage')).toHaveValue('THREE_TO_SIX_MONTHS');
  await page.locator('#recommended-age-max').fill('12');
  await expect(page.locator('#recommended-age-max-error')).toHaveText('Độ tuổi đến phải lớn hơn hoặc bằng độ tuổi từ.');
  await page.locator('#recommended-age-max').fill('217');
  await expect(page.locator('#recommended-age-max-error')).toHaveText('Độ tuổi tối đa là 216 tháng (18 tuổi).');
  await page.locator('#recommended-age-max').fill('60');
  await expect(page.locator('#recommended-age-max-error')).toHaveCount(0);
});

test('shows both market sources and avoids claiming external baseline is MamiHub-only', async ({ page }) => {
  await fillPricing(page);
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: { ...response, source: 'BASELINE', similarListingCount: 10, confidence: 'MEDIUM', marketSources: { internalCount: 2, externalCount: 8 } } }));
  await analyze(page).click();
  await expect(card(page)).toContainText('Gợi ý ước tính');
  await expect(card(page)).toContainText('2 tin MamiHub + 8 nguồn tham khảo thị trường');
  await expect(card(page)).toContainText('Độ tin cậy: Trung bình');
});

test('labels original-price-only baseline as an estimate and preserves seller choice', async ({ page }) => {
  await fillPricing(page);
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: { ...response, source: 'BASELINE', confidence: 'LOW', similarListingCount: 0, marketSources: { internalCount: 0, externalCount: 0 } } }));
  await analyze(page).click();
  await expect(card(page)).toContainText('Gợi ý ước tính');
  await expect(card(page)).toContainText('Chưa có đủ dữ liệu sản phẩm tương tự để đối chiếu.');
  await expect(card(page)).toContainText('KHOẢNG GIÁ ƯỚC TÍNH');
  await expect(card(page)).not.toContainText('KHOẢNG GIÁ THAM KHẢO');
  await expect(card(page)).toContainText('Độ tin cậy: Thấp');
  await expect(page.locator('#price-input')).toHaveValue('550.000');
  await expect(page.locator('#btn-submit')).toBeEnabled();
});

test('market timeout shows a plain estimate message without provider details', async ({ page }) => {
  await fillPricing(page);
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: { ...response, source: 'BASELINE', confidence: 'LOW', similarListingCount: 0,
    marketSources: { internalCount: 0, externalCount: 0 }, marketSearchAttempted: true, marketSearchSuccess: false, marketSearchFailureReason: 'TIMEOUT', pricingMethod: 'RULE_FALLBACK' } }));
  await analyze(page).click();
  await expect(card(page)).toContainText('KHOẢNG GIÁ ƯỚC TÍNH');
  await expect(card(page)).toContainText('Chưa thể lấy dữ liệu thị trường ở lần phân tích này. Mức giá dưới đây chỉ mang tính ước tính.');
  await expect(card(page)).not.toContainText('0 sản phẩm tương tự');
  await expect(card(page)).not.toContainText('OpenRouter');
  await expect(card(page)).not.toContainText('TIMEOUT');
  await expect(card(page)).not.toContainText('Exa');
});

test('external-only comparables use market labels and real source counts', async ({ page }) => {
  await fillPricing(page);
  await page.route('**/api/products/pricing-suggestion', route => route.fulfill({ json: { ...response, source: 'BASELINE', confidence: 'LOW', similarListingCount: 0,
    marketSources: { internalCount: 0, externalCount: 4 }, marketSearchAttempted: true, marketSearchSuccess: true, pricingMethod: 'EXTERNAL_MARKET' } }));
  await analyze(page).click();
  await expect(card(page)).toContainText('KHOẢNG GIÁ THAM KHẢO');
  await expect(card(page)).not.toContainText('KHOẢNG GIÁ ƯỚC TÍNH');
  await expect(card(page)).toContainText('4 sản phẩm tương tự');
  await expect(card(page)).toContainText('0 tin MamiHub + 4 nguồn tham khảo thị trường');
  await expect(card(page)).not.toContainText('0 sản phẩm tương tự');
});

test('shows market loading only after server progress, handles fragmented stream and final result', async ({ page }) => {
  await fillPricing(page);
  await page.evaluate(result => {
    const original = window.fetch.bind(window);
    const encoder = new TextEncoder();
    const streamWindow = window as Window & { releasePricingStream?: () => void };
    window.fetch = async (target, init) => {
      const url = typeof target === 'string' ? target : target instanceof URL ? target.href : target.url;
      if (!url.endsWith('/products/pricing-suggestion')) return original(target, init);
      return new Response(new ReadableStream<Uint8Array>({ start(controller) {
        controller.enqueue(encoder.encode('{"type":"progress","stage":"MARKET_'));
        controller.enqueue(encoder.encode('SEARCH"}\n'));
        streamWindow.releasePricingStream = () => {
          controller.enqueue(encoder.encode(JSON.stringify({ type: 'progress', stage: 'ANALYSIS' }) + '\n'));
          controller.enqueue(encoder.encode(JSON.stringify({ type: 'result', result }) + '\n'));
          controller.close();
        };
      } }), { headers: { 'Content-Type': 'application/x-ndjson' } });
    };
  }, response);
  await analyze(page).click();
  await expect(card(page)).toContainText('Đang tham khảo thêm giá thị trường...');
  await expect(page.locator('#btn-submit')).toBeEnabled();
  await page.evaluate(() => { (window as Window & { releasePricingStream?: () => void }).releasePricingStream?.(); });
  await expect(card(page).getByText('Phân tích bởi MamiHub AI', { exact: true })).toBeVisible();
  await expect(page.locator('#price-input')).toHaveValue('550.000');
});
