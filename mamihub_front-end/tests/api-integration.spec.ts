import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
import { authNavigationDiagnostics } from './auth-navigation-diagnostics';
interface Fixture { prefix: string; password: string; users: Record<'buyer' | 'seller' | 'admin', { id: string; email: string }>; categoryId: string; saleId: string; freeId: string; chatId: string; addressId: string }
const backend = 'http://127.0.0.1:3100';
let fixture: Fixture;
async function login(page: Page, name: 'buyer' | 'seller' | 'admin') {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(fixture.users[name].email);
  await page.locator('#login-password').fill(fixture.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(name === 'admin' ? /\/admin\/dashboard$/ : /4173\/$/);
}
async function token(request: APIRequestContext, name: 'buyer' | 'seller' | 'admin') {
  const response = await request.get(`${backend}/__test__/token/${name}`);
  expect(response.status()).toBe(200);
  return (await response.json() as { accessToken: string }).accessToken;
}
test.beforeAll(async ({ request }) => { fixture = await (await request.get(`${backend}/__test__/fixture`)).json() as Fixture; });
test.beforeEach(async ({ request }) => { expect((await request.post(`${backend}/__test__/reset-throttle`)).ok()).toBeTruthy(); });
test.afterAll(async ({ request }, testInfo) => {
  // Worker restarts must retain the server fixture. Clean only after the last
  // journey; server shutdown also cleans fixtures if the runner is interrupted.
  if (!testInfo.title.startsWith('change password')) return;
  expect((await request.post(`${backend}/__test__/cleanup`)).ok()).toBeTruthy();
});
test('Privacy-L1 actual seller/admin responses minimize PII and buyer history remains usable', async ({ page, request }, testInfo) => {
  const buyerHeaders = { Authorization: `Bearer ${await token(request, 'buyer')}` };
  const sellerHeaders = { Authorization: `Bearer ${await token(request, 'seller')}` };
  const adminHeaders = { Authorization: `Bearer ${await token(request, 'admin')}` };
  const addresses = await (await request.get(`${backend}/api/addresses`, { headers: buyerHeaders })).json() as { id: string; phone: string; address: string }[];
  expect((await request.put(`${backend}/api/cart/items/${fixture.chatId}`, { headers: buyerHeaders, data: { quantity: 1 } })).status()).toBe(200);
  const created = await request.post(`${backend}/api/orders`, { headers: buyerHeaders, data: { addressId: addresses[0].id, productIds: [fixture.chatId], paymentMethod: 'COD' } });
  expect(created.status()).toBe(201); const order = await created.json() as { id: string };
  const detailUrl = `${backend}/api/seller/orders/${order.id}`;
  expect((await request.get(detailUrl)).status()).toBe(401);
  expect((await request.get(detailUrl, { headers: buyerHeaders })).status()).toBe(404);
  expect((await request.get(detailUrl, { headers: adminHeaders })).status()).toBe(404);
  const list = await (await request.get(`${backend}/api/seller/orders`, { headers: sellerHeaders })).json();
  expect(JSON.stringify(list)).not.toContain(addresses[0].phone); expect(JSON.stringify(list)).not.toContain(addresses[0].address);
  const waiting = await (await request.get(detailUrl, { headers: sellerHeaders })).json(); expect(waiting.delivery.available).toBe(false);
  expect((await request.post(`${backend}/api/seller/orders/${order.id}/action`, { headers: sellerHeaders, data: { action: 'ACCEPT' } })).status()).toBe(201);
  await login(page, 'seller'); await page.goto('/profile?tab=orders');
  const card = page.getByRole('article').filter({ hasText: order.id });
  await expect(card.getByText(addresses[0].phone, { exact: true })).toHaveCount(0);
  await card.getByRole('button', { name: 'Xem thông tin giao nhận', exact: true }).click();
  await expect(card.getByText(addresses[0].phone, { exact: true })).toBeVisible();
  await page.setViewportSize({ width: 375, height: 812 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('privacy-legacy-delivery-mobile.png'), fullPage: true });
  expect(await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage } }))).not.toContain(addresses[0].phone);
  const permitted = await request.get(detailUrl, { headers: sellerHeaders }); expect(permitted.headers()['cache-control']).toBe('no-store');
  const fields = (await permitted.json()).delivery.address; expect(Object.keys(fields).sort()).toEqual(['address', 'instructions', 'phone', 'recipientName']);
  const cancellation = page.waitForResponse(response => response.url().endsWith(`/api/seller/orders/${order.id}/action`) && response.request().method() === 'POST');
  await card.getByRole('button', { name: 'Từ chối và hoàn kho', exact: true }).click();
  expect((await cancellation).status()).toBe(201);
  await expect(card.getByText(addresses[0].phone, { exact: true })).toHaveCount(0);
  expect((await (await request.get(detailUrl, { headers: sellerHeaders })).json()).delivery.available).toBe(false);
  for (const endpoint of ['/api/admin/orders', `/api/admin/orders/${order.id}`]) {
    const body = await (await request.get(`${backend}${endpoint}`, { headers: adminHeaders })).json();
    expect(JSON.stringify(body)).not.toContain(addresses[0].phone); expect(JSON.stringify(body)).not.toContain(addresses[0].address);
    for (const row of endpoint === '/api/admin/orders' ? body.items : [body]) { expect(row).not.toHaveProperty('address'); expect(row.buyer).not.toHaveProperty('email'); }
  }
  await page.getByRole('button', { name: 'Menu tài khoản', exact: true }).click(); await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  await login(page, 'admin'); await page.goto(`/admin/orders/${order.id}`);
  await expect(page.getByText('Thông tin giao nhận riêng tư không hiển thị tại đây.')).toBeVisible();
  await expect(page.locator('main')).not.toContainText(addresses[0].phone);
  await page.getByRole('button', { name: 'Menu quản trị viên', exact: true }).click(); await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  await login(page, 'buyer'); await page.goto(`/orders/${order.id}`);
  await expect(page.getByText(addresses[0].phone, { exact: true })).toBeVisible();
});

test('Privacy-L2 actual auth switches buyer to seller, revokes and reauthenticates safely', async ({ page, request }) => {
  let release!: () => void; let started!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const began = new Promise<void>(resolve => { started = resolve; });
  let deferBuyer = true;
  await page.route('**/api/orders?*', async route => {
    if (!deferBuyer) { await route.continue(); return; }
    deferBuyer = false;
    const original = await route.fetch(); started(); await gate;
    await route.fulfill({ response: original }).catch(() => { /* Generation cancels the old browser request. */ });
  });
  await login(page, 'buyer'); await began;
  expect(await page.evaluate(() => Object.keys(JSON.parse(sessionStorage.getItem('mamihub-session')!)).sort())).toEqual(['accessToken', 'refreshToken']);
  await page.getByRole('button', { name: 'Menu tài khoản', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
  await page.locator('#login-email').fill(fixture.users.seller.email);
  await page.locator('#login-password').fill(fixture.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/4173\/$/); release();
  await page.getByRole('button', { name: 'Menu tài khoản', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Hồ sơ của tôi', exact: true }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.locator('main')).not.toContainText('BrowserBuyer');
  expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }))).not.toContain(fixture.users.buyer.email);
  await page.reload(); await expect(page).toHaveURL(/\/profile$/);
  await expect(page.locator('main')).not.toContainText('BrowserBuyer');
  const refresh = await page.evaluate(() => (JSON.parse(sessionStorage.getItem('mamihub-session')!) as { refreshToken: string }).refreshToken);
  expect((await request.post(`${backend}/api/auth/logout`, { data: { token: refresh } })).status()).toBe(200);
  await page.getByRole('button', { name: 'Menu tài khoản', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Đơn đang bán', exact: true }).click();
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fprofile/);
  expect(await page.evaluate(() => sessionStorage.getItem('mamihub-session'))).toBeNull();
  await page.locator('#login-email').fill(fixture.users.seller.email);
  await page.locator('#login-password').fill(fixture.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/profile\?tab=orders$/);
  await expect(page.locator('main')).not.toContainText('BrowserBuyer');
  const adminHeaders = { Authorization: `Bearer ${await token(request, 'admin')}` };
  const sellerAdminUrl = `${backend}/api/admin/users/${fixture.users.seller.id}`;
  try {
    expect((await request.patch(sellerAdminUrl, { headers: adminHeaders, data: { suspended: true, reason: 'Synthetic Privacy-L2 auth-boundary verification' } })).status()).toBe(200);
    await page.reload(); await expect(page).toHaveURL(/\/login\?returnTo=%2Fprofile/);
    expect(await page.evaluate(() => sessionStorage.getItem('mamihub-session'))).toBeNull();
  } finally {
    expect((await request.patch(sellerAdminUrl, { headers: adminHeaders, data: { suspended: false } })).status()).toBe(200);
  }
});

test('real catalog, favorites and authoritative COD checkout survive reload', async ({ page, request }) => {
  await login(page, 'buyer');
  await page.getByRole('link', { name: /Browser category/ }).and(page.locator(`a[href="/products?category=${fixture.categoryId}"]`)).click();
  await expect(page).toHaveURL(new RegExp(`category=${fixture.categoryId}`));
  await expect(page.getByText(`${fixture.prefix}-sale`, { exact: true }).first()).toBeVisible();
  await page.goto(`/products/${fixture.saleId}`);
  await expect(page.getByRole('heading', { name: `${fixture.prefix}-sale`, exact: true })).toBeVisible();
  await page.getByRole('button', { name: /Thêm vào giỏ/ }).click();
  await expect(page.getByText('Đã thêm vào giỏ hàng.', { exact: true })).toBeVisible();
  await page.reload();
  await page.goto('/cart');
  await expect(page.getByRole('button', { name: /Nhắn|Chat/i })).toHaveCount(0);
  await expect(page.locator('[data-demo-action="chat"]')).toHaveCount(0);
  await expect(page.getByText(`${fixture.prefix}-sale`, { exact: true }).first()).toBeVisible();
  const access = await token(request, 'buyer');
  const headers = { Authorization: `Bearer ${access}` };
  // A failed favorite must keep the item in the cart.
  await page.route(`**/api/favorites/${fixture.saleId}`, route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'Favorite temporarily unavailable' }) }));
  await page.getByRole('button', { name: 'Lưu để mua sau' }).click();
  await expect(page.getByText('Favorite temporarily unavailable', { exact: true })).toBeVisible();
  await expect(page.getByText(`${fixture.prefix}-sale`, { exact: true }).first()).toBeVisible();
  const retained = await (await request.get(`${backend}/api/cart`, { headers })).json() as { items: { productId: string }[] };
  expect(retained.items.some(item => item.productId === fixture.saleId)).toBeTruthy();
  await page.unroute(`**/api/favorites/${fixture.saleId}`);
  expect((await request.put(`${backend}/api/favorites/${fixture.saleId}`, { headers })).status()).toBe(200);
  await page.goto('/products?favorites=1');
  await expect(page.getByText(`${fixture.prefix}-sale`, { exact: true }).first()).toBeVisible();
  // Buy-now selects the item after reloading; the UI requests a server quote.
  await page.goto(`/products/${fixture.saleId}`);
  await page.locator('#buy-now-btn').click();
  await expect(page).toHaveURL(/\/checkout$/);
  await expect(page.getByRole('button', { name: /Nhắn|Chat/i })).toHaveCount(0);
  await expect(page.locator('[data-demo-action="chat"]')).toHaveCount(0);
  await expect(page.getByText('130.000', { exact: false }).first()).toBeVisible();
  await expect(page.locator('main')).not.toContainText(/voucher|mã giảm giá/i);
  const createRequest = page.waitForRequest(request => new URL(request.url()).pathname === '/api/orders' && request.method() === 'POST');
  await page.getByRole('button', { name: /Đặt hàng|Hoàn tất|Thanh toán/ }).last().click();
  expect((await createRequest).postDataJSON()).not.toHaveProperty('couponCode');
  await expect(page).toHaveURL(/\/orders\/[^/]+$/);
  await expect(page.getByText(`${fixture.prefix}-sale`, { exact: true }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByText(`${fixture.prefix}-sale`, { exact: true }).first()).toBeVisible();
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('heading', { name: 'Chi tiết đơn hàng', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.screenshot({ path: `.cache/redesign/order-detail-${width}.png` });
  }
  await expect(page.getByRole('link', { name: 'Xác nhận kết quả nhận hàng', exact: true })).toHaveCount(0);
  const orderId = page.url().split('/').at(-1)!;
  const storedOrder = await (await request.get(`${backend}/api/orders/${orderId}`, { headers })).json();
  expect(storedOrder).toMatchObject({ couponCode: null, discountAmount: 0, totals: { subtotal: 100000, shipping: 30000, voucherDiscount: 0, total: 130000 } });
  const sellerHeaders = { Authorization: `Bearer ${await token(request, 'seller')}` };
  expect((await request.post(`${backend}/api/seller/orders/${orderId}/action`, { headers: sellerHeaders, data: { action: 'ACCEPT' } })).status()).toBe(201);
  expect((await request.post(`${backend}/api/seller/orders/${orderId}/action`, { headers: sellerHeaders, data: { action: 'SHIP' } })).status()).toBe(201);
  await page.reload();
  await page.getByRole('link', { name: 'Xác nhận kết quả nhận hàng', exact: true }).click();
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('heading', { name: 'Xác nhận nhận hàng', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.screenshot({ path: `.cache/redesign/inspection-${width}.png` });
  }
  const cart = await (await request.get(`${backend}/api/cart`, { headers })).json() as { items: unknown[] };
  expect(cart.items).toHaveLength(0);
});
test('free exchange uses requests and admin screens enforce roles', async ({ page, request }) => {
  await login(page, 'buyer');
  await page.goto('/admin');
  await expect(page.getByText(/Chỉ ADMIN|quản trị|quyền truy cập/i).first()).toBeVisible();
  await page.goto(`/products/${fixture.freeId}`);
  await expect(page.getByRole('button', { name: /Thêm vào giỏ/ })).toHaveCount(0);
  await page.getByRole('button', { name: /yêu cầu nhận/i }).click();
  await expect(page).toHaveURL(/\/exchanges$/);
  await expect(page.getByText(/Browser buyer · Chờ phản hồi/)).toBeVisible();
  const access = await token(request, 'seller');
  const result = await (await request.get(`${backend}/api/exchanges`, { headers: { Authorization: `Bearer ${access}` } })).json() as { items: { id: string }[] };
  expect((await request.patch(`${backend}/api/exchanges/${result.items[0].id}`, { headers: { Authorization: `Bearer ${access}` }, data: { status: 'ACCEPTED' } })).status()).toBe(200);
  await page.reload();
  await expect(page.getByText(/Browser buyer · Đã chấp nhận/)).toBeVisible();
  await page.context().clearCookies();
  await page.evaluate(() => sessionStorage.clear());
  await login(page, 'admin');
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible();
});
test('registration verifies emailed code and password reset uses a one-use token', async ({ page, request }, testInfo) => {
  // Keep diagnostic output allowlisted: never attach bodies, credentials or JWT values.
  const responses: { method: string; path: string; status: number; bearer: boolean }[] = [];
  const navigations: string[] = [];
  const consoleErrors: string[] = [];
  page.on('response', response => {
    const path = new URL(response.url()).pathname;
    if (path.startsWith('/api/auth/') || path === '/api/users/me') responses.push({
      method: response.request().method(), path, status: response.status(),
      bearer: Boolean(response.request().headers().authorization),
    });
  });
  page.on('framenavigated', frame => { if (frame === page.mainFrame()) navigations.push(new URL(frame.url()).pathname); });
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push('console.error'); });
  page.on('pageerror', () => { consoleErrors.push('pageerror'); });
  try {
    const email = `${fixture.prefix}-register@example.com`;
    await page.goto('/register?returnTo=%2Flistings%2Fnew');
    await page.locator('#register-name').fill('Browser New User');
    await page.locator('#register-email').fill(email);
    await page.locator('#register-password').fill(fixture.password);
    await page.locator('#register-confirm-password').fill(fixture.password);
    const registered = page.waitForResponse(response => response.url().endsWith('/api/auth/register') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click();
    expect((await registered).status()).toBe(201);
    await expect(page).toHaveURL(/\/verify-otp\?email=/);
    const message = await (await request.get(`${backend}/__test__/mail/${encodeURIComponent(email)}`)).json() as { code: string };
    await page.getByLabel('Mã xác minh').fill(message.code);
    const verified = page.waitForResponse(response => response.url().endsWith('/api/auth/verify-email') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Xác minh email', exact: true }).click();
    expect((await verified).status()).toBe(200);
    await expect(page).toHaveURL(/\/login\?returnTo=%2Flistings%2Fnew$/);
    // URL changes before the lazy Login page commits; the OTP form also labels
    // its input "Email". Wait for the destination's input, not the old OTP input.
    await page.locator('#login-email').fill(email);
    await expect(page.locator('#login-email')).toHaveValue(email);
    await page.locator('#login-password').fill(fixture.password);
    const loggedIn = page.waitForResponse(response => response.url().endsWith('/api/auth/login') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    expect((await loggedIn).status()).toBe(200);
    await expect(page).toHaveURL(/\/listings\/new$/);
    await expect(page.locator('#product-name')).toBeVisible();
    // A reload must recover the real JWT/session via /users/me and the route guard.
    const recovered = page.waitForResponse(response => response.url().endsWith('/api/users/me') && response.request().method() === 'GET');
    await page.reload();
    expect((await recovered).status()).toBe(200);
    await expect(page.locator('#product-name')).toBeVisible();
    await expect(page).toHaveURL(/\/listings\/new$/);
    expect((await request.post(`${backend}/api/auth/forgot-password`, { data: { email } })).status()).toBe(200);
    const reset = await (await request.get(`${backend}/__test__/mail/${encodeURIComponent(email)}`)).json() as { token: string };
    await page.goto(`/verify-otp?recovery=1&token=${reset.token}`);
    await page.locator('#reset-password').fill(`${fixture.password}-new`);
    await page.locator('#reset-confirmation').fill(`${fixture.password}-new`);
    await page.getByRole('button', { name: 'Lưu mật khẩu mới', exact: true }).click();
    await expect(page).toHaveURL(/\/login$/);
    expect((await request.post(`${backend}/api/auth/reset-password`, { data: { token: reset.token, password: fixture.password } })).status()).toBe(400);
  } finally {
    const sessionPresent = await page.evaluate(() => {
      const value: unknown = JSON.parse(sessionStorage.getItem('mamihub-session') ?? 'null');
      return Boolean(value && typeof value === 'object' && 'accessToken' in value && 'refreshToken' in value);
    });
    await testInfo.attach('auth-flow-diagnostics', { contentType: 'application/json', body: JSON.stringify({ responses, navigations, consoleErrors, sessionPresent, finalPath: new URL(page.url()).pathname }) });
  }
});
test('listing upload and submission stays private until admin approval', async ({ page, request }) => {
  await login(page, 'seller');
  await page.goto('/listings/new');
  const image = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jD1EAAAAASUVORK5CYII=', 'base64');
  const uploaded = page.waitForResponse(response => response.url().endsWith('/api/uploads/images') && response.request().method() === 'POST');
  await page.locator('#listing-photo').setInputFiles({ name: 'test.png', mimeType: 'image/png', buffer: image });
  expect((await uploaded).status()).toBe(201);
  await page.locator('#product-name').fill(`${fixture.prefix}-new-listing`);
  await page.locator('#category-select').selectOption(fixture.categoryId);
  await page.getByLabel('T\u1ec9nh / Th\u00e0nh ph\u1ed1', { exact: true }).selectOption('01');
  await page.getByLabel('Ph\u01b0\u1eddng / X\u00e3', { exact: true }).selectOption('00004');
  await page.locator('#price-input').fill('200000');
  await page.locator('#product-desc').fill('A real browser listing submitted for moderation.');
  await page.getByLabel('T\u1ec9nh / Th\u00e0nh ph\u1ed1', { exact: true }).selectOption('01');
  await page.getByLabel('Ph\u01b0\u1eddng / X\u00e3', { exact: true }).selectOption('00004');
  await page.locator('#btn-submit').click();
  await expect(page).toHaveURL(/\/profile$/);
  const access = await token(request, 'seller');
  const own = await (await request.get(`${backend}/api/users/me/products`, { headers: { Authorization: `Bearer ${access}` } })).json() as { items: { id: string; name: string; status: string }[] };
  const listing = own.items.find(item => item.name === `${fixture.prefix}-new-listing`);
  expect(listing?.status).toBe('PENDING');
  if (!listing) throw new Error('Listing was not created');
  expect((await request.get(`${backend}/api/products/${listing.id}`)).status()).toBe(404);
  await page.evaluate(() => sessionStorage.clear());
  await login(page, 'admin');
  await page.goto('/admin/listings/pending');
  const row = page.getByRole('row').filter({ hasText: `${fixture.prefix}-new-listing` });
  await row.getByRole('button', { name: `Duyệt tin ${fixture.prefix}-new-listing`, exact: true }).click();
  await expect(row).toHaveCount(0);
  expect((await request.get(`${backend}/api/products/${listing.id}`)).status()).toBe(200);
});

test('guest private routes return after login; 404 and mobile discovery work', async ({ page, request }, testInfo) => {
  // Existing auth journeys exercise the real controller rate limit. This
  // redirect regression uses a real AuthService session via the test harness
  // so repeated automated logins do not exhaust the six-login/minute budget.
  await page.route('**/api/auth/login', async route => {
    const response = await request.get(`${backend}/__test__/token/buyer`);
    await route.fulfill({ response });
  });
  await page.goto('/cart');
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  await page.getByLabel('Email', { exact: true }).fill(fixture.users.buyer.email);
  await page.getByLabel('Mật khẩu', { exact: true }).fill(fixture.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/cart$/);
  await expect(page.getByRole('heading', { name: /Giỏ hàng của mẹ/, level: 1 })).toBeVisible();
  await page.goto('/a-route-that-does-not-exist');
  await expect(page.getByRole('heading', { name: 'Không tìm thấy trang' })).toBeVisible();
  await page.getByRole('link', { name: 'Khám phá sản phẩm', exact: true }).first().click();
  // Old shared URLs used the int32 ceiling, beyond ListingQueryDto's limit.
  const legacyResponse = page.waitForResponse(response => response.url().includes('/api/products?') && response.request().method() === 'GET');
  await page.goto('/products?max=2147483647');
  const legacy = await legacyResponse;
  expect(legacy.status()).toBe(200);
  expect(new URL(legacy.url()).searchParams.has('max')).toBe(false);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Bộ lọc', exact: true }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Đến', { exact: true })).toHaveValue('');
  await dialog.getByLabel('Đến', { exact: true }).fill('1000000001');
  await dialog.getByRole('button', { name: 'Áp dụng giá', exact: true }).click();
  await expect(dialog.getByRole('alert')).toHaveText('Giá không được vượt quá 1.000.000.000đ.');
  await dialog.getByLabel('Đến', { exact: true }).fill('1000000000');
  await dialog.getByRole('button', { name: 'Áp dụng giá', exact: true }).click();
  await expect(page).not.toHaveURL(/max=/);
  const condition = dialog.getByRole('checkbox', { name: 'Còn tốt', exact: true });
  await condition.click();
  // The controlled checkbox reflects React Router's asynchronous query update.
  await expect(condition).toBeChecked();
  await expect(page).toHaveURL(/condition=GOOD/);
  await expect(page).not.toHaveURL(/max=/);
  await dialog.getByLabel('Loại tin đăng', { exact: true }).selectOption('FREE_EXCHANGE');
  await dialog.getByRole('button', { name: 'Xem kết quả' }).click();
  await expect(page).toHaveURL(/listingType=FREE_EXCHANGE/);
  await expect(page.getByText(`${fixture.prefix}-free`, { exact: true }).first()).toBeVisible();
  await expect(page.getByText(`${fixture.prefix}-sale`, { exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Tin nhắn', exact: true })).toHaveCount(0);
  const horizontalOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  expect(horizontalOverflow).toBe(false);
  await page.screenshot({ path: testInfo.outputPath('mobile-discovery.png'), fullPage: true });
});

async function authenticate(page: Page, request: APIRequestContext, name: 'buyer' | 'seller' | 'admin') {
  const response = await request.get(`${backend}/__test__/token/${name}`);
  expect(response.ok()).toBeTruthy();
  const session = await response.json() as { accessToken: string; refreshToken: string };
  await page.goto('/login');
  await page.evaluate(values => sessionStorage.setItem('mamihub-session', JSON.stringify(values)), session);
}

test('seller preserves gallery when editing and sees rejection reason before resubmission', async ({ page, request }) => {
  await authenticate(page, request, 'seller');
  await page.goto(`/listings/new?edit=${fixture.saleId}`);
  await expect(page.getByLabel(/^Tên sản phẩm/)).toHaveValue(`${fixture.prefix}-sale`);
  await page.locator('#product-desc').fill('Updated listing description; existing owned images must be preserved.');
  await page.getByLabel('T\u1ec9nh / Th\u00e0nh ph\u1ed1', { exact: true }).selectOption('01');
  await page.getByLabel('Ph\u01b0\u1eddng / X\u00e3', { exact: true }).selectOption('00004');
  await page.locator('#btn-submit').click();
  await expect(page).toHaveURL(/\/profile$/);
  const admin = await token(request, 'admin');
  const headers = { Authorization: `Bearer ${admin}` };
  const reason = 'Please add a clearer condition description.';
  expect((await request.patch(`${backend}/api/admin/products/${fixture.saleId}`, { headers, data: { status: 'REJECTED', reason } })).status()).toBe(200);
  await page.reload();
  await page.getByRole('navigation', { name: 'Tài khoản MamiHub' }).getByRole('link', { name: 'Tin của tôi', exact: true }).click();
  await expect(page.getByText(`Lý do từ chối: ${reason}`)).toBeVisible();
  const article = page.locator('article').filter({ hasText: `${fixture.prefix}-sale` });
  await article.getByRole('button', { name: 'Sửa tin', exact: true }).click();
  await expect(page.locator('#product-desc')).toHaveValue('Updated listing description; existing owned images must be preserved.');
  await page.getByLabel('T\u1ec9nh / Th\u00e0nh ph\u1ed1', { exact: true }).selectOption('01');
  await page.getByLabel('Ph\u01b0\u1eddng / X\u00e3', { exact: true }).selectOption('00004');
  await page.locator('#btn-submit').click();
  await expect(page).toHaveURL(/\/profile$/);
  const seller = await token(request, 'seller');
  const owned = await (await request.get(`${backend}/api/users/me/products`, { headers: { Authorization: `Bearer ${seller}` } })).json() as { items: { id: string; status: string; rejectionReason: string | null; images: string[] }[] };
  const listing = owned.items.find(item => item.id === fixture.saleId);
  expect(listing?.status).toBe('PENDING');
  expect(listing?.rejectionReason).toBeNull();
  expect(listing?.images).toHaveLength(1);
});

test('profile, admin review, category, report and user moderation have real outcomes', async ({ page, request }) => {
  await authenticate(page, request, 'buyer');
  await page.goto('/profile');
  await page.getByRole('button', { name: 'Chỉnh sửa hồ sơ', exact: true }).click();
  await page.getByRole('dialog').getByLabel('Họ và tên').fill('Browser buyer updated');
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Browser buyer updated', exact: true })).toBeVisible();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const buyer = await token(request, 'buyer');
  const reportCreated = await request.post(`${backend}/api/reports`, { headers: { Authorization: `Bearer ${buyer}` }, data: { productId: fixture.freeId, reason: 'OTHER', description: `${fixture.prefix}-report` } });
  expect(reportCreated.status()).toBe(201);
  const reportId = (await reportCreated.json() as { id: string }).id;
  // Establish the moderation fixture even when this journey is run in isolation.
  const seller = await token(request, 'seller');
  expect((await request.patch(`${backend}/api/products/${fixture.saleId}`, { headers: { Authorization: `Bearer ${seller}` }, data: { name: `${fixture.prefix}-sale` } })).status()).toBe(200);
  await authenticate(page, request, 'admin');
  await page.goto(`/admin/listings/${fixture.saleId}`);
  await expect(page.getByRole('heading', { name: `${fixture.prefix}-sale`, exact: true })).toBeVisible();
  await page.goto('/admin/categories');
  await page.getByRole('button', { name: 'Thêm danh mục', exact: true }).click();
  await page.getByLabel('Tên danh mục').fill(`${fixture.prefix}-category`);
  await page.getByLabel('Đường dẫn', { exact: true }).fill(`${fixture.prefix}-managed`);
  await page.getByRole('button', { name: 'Lưu danh mục', exact: true }).click();
  const category = page.getByRole('row').filter({ hasText: `${fixture.prefix}-category` });
  await expect(category).toBeVisible();
  await category.getByRole('button', { name: `Thao tác danh mục ${fixture.prefix}-category` }).click();
  await page.getByRole('menuitem', { name: 'Ngừng hiển thị', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(category.getByText('Ngừng hiển thị', { exact: true })).toBeVisible();
  await page.goto(`/admin/reports/${reportId}`);
  await expect(page.getByText(`${fixture.prefix}-report`, { exact: true })).toBeVisible();
  const review = page.waitForResponse(response => response.request().method() === 'PATCH' && response.url().endsWith(`/admin/reports/${reportId}`));
  await page.getByRole('button', { name: 'Đã giải quyết', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click();
  expect((await review).status()).toBe(200);
  await page.goto('/admin/users');
  const user = page.getByRole('row').filter({ hasText: fixture.users.buyer.email });
  await user.getByRole('button', { name: 'Thao tác tài khoản Browser buyer updated' }).click();
  await page.getByRole('menuitem', { name: 'Khóa tài khoản', exact: true }).click();
  await page.getByLabel('Lý do quản trị').fill('Khóa tài khoản trong kiểm thử quản trị');
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(user.getByText('Đã khóa', { exact: true })).toBeVisible();
  await user.getByRole('button', { name: 'Thao tác tài khoản Browser buyer updated' }).click();
  await page.getByRole('menuitem', { name: 'Mở khóa tài khoản', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Xác nhận', exact: true }).click();
  await expect(user.getByText('Hoạt động', { exact: true })).toBeVisible();
});

test('owner completes free giveaway and it stops accepting new requests', async ({ page, request }) => {
  await authenticate(page, request, 'seller');
  await page.goto('/exchanges');
  const item = page.locator('article').filter({ hasText: `${fixture.prefix}-free` });
  await item.getByRole('button', { name: 'Xác nhận đã trao đồ' }).click();
  await expect(item.getByText(/Đã trao đồ/)).toBeVisible();
  const completed = await request.get(`${backend}/api/products/${fixture.freeId}`);
  expect(completed.status()).toBe(200);
  expect((await completed.json() as { status: string }).status).toBe('SOLD');
  const buyer = await token(request, 'buyer');
  expect((await request.post(`${backend}/api/exchanges`, { headers: { Authorization: `Bearer ${buyer}` }, data: { productId: fixture.freeId } })).status()).toBe(404);
});


test('structured address autocomplete, default, checkout snapshot and manual fallback at 390px', async ({ page, request }, testInfo) => {
  await authenticate(page, request, 'buyer'); await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/products/${fixture.addressId}`); await page.locator('#buy-now-btn').click();
  await expect(page).toHaveURL(/\/checkout$/);
  await page.getByRole('button', { name: 'Thêm địa chỉ', exact: true }).click();
  await page.getByLabel('Họ tên người nhận', { exact: true }).fill('Address Journey Buyer');
  await page.getByLabel('Số điện thoại', { exact: true }).fill('0901234567');
  await page.getByLabel('Tỉnh / Thành phố', { exact: true }).selectOption('01');
  await page.getByLabel('Phường / Xã', { exact: true }).selectOption('00004');
  await page.getByRole('combobox', { name: 'Địa chỉ chi tiết' }).fill('12 Nguyen Hue');
  await expect(page.getByRole('option', { name: /12 Nguyễn Huệ/ })).toBeVisible();
  await page.getByRole('combobox', { name: 'Địa chỉ chi tiết' }).press('ArrowDown');
  await page.getByRole('combobox', { name: 'Địa chỉ chi tiết' }).press('Enter');
  await expect(page.getByRole('combobox', { name: 'Địa chỉ chi tiết' })).toHaveValue('12 Nguyễn Huệ');
  await page.getByLabel('Đặt làm địa chỉ mặc định').check(); await page.getByRole('button', { name: 'Lưu địa chỉ', exact: true }).click();
  await expect(page.getByText('12 Nguyễn Huệ, Phường Ba Đình, Thành phố Hà Nội', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  await page.screenshot({ path: testInfo.outputPath('mobile-checkout-address.png'), fullPage: true });
  await page.getByRole('button', { name: /Đặt hàng|Hoàn tất|Thanh toán/ }).last().click();
  await expect(page).toHaveURL(/\/orders\/[^/]+$/);
  const orderId = page.url().split('/').at(-1);
  const buyer = await token(request, 'buyer'); const headers = { Authorization: `Bearer ${buyer}` };
  const saved = await (await request.get(`${backend}/api/addresses`, { headers })).json() as { id: string; recipientName: string }[];
  const address = saved.find(item => item.recipientName === 'Address Journey Buyer'); if (!address) throw new Error('Saved address missing');
  expect((await request.delete(`${backend}/api/addresses/${address.id}`, { headers })).status()).toBe(200);
  await page.reload(); await expect(page.getByText('12 Nguyễn Huệ, Phường Ba Đình, Thành phố Hà Nội', { exact: true })).toBeVisible();
  const order = await (await request.get(`${backend}/api/orders/${orderId}`, { headers })).json() as { address: { provinceCode: string; wardCode: string; addressLine: string } };
  expect(order.address).toMatchObject({ provinceCode: '01', wardCode: '00004', addressLine: '12 Nguyễn Huệ' });
  await page.goto('/profile/addresses'); await page.getByRole('button', { name: 'Thêm địa chỉ', exact: true }).click();
  await page.route('**/api/locations/autocomplete?*', route => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ message: 'Provider unavailable' }) }));
  await page.getByLabel('Họ tên người nhận').fill('Manual Buyer'); await page.getByLabel('Số điện thoại', { exact: true }).fill('0901234567');
  await page.getByLabel('Tỉnh / Thành phố', { exact: true }).selectOption('01'); await page.getByLabel('Phường / Xã', { exact: true }).selectOption('00004');
  await page.getByRole('combobox', { name: 'Địa chỉ chi tiết' }).fill('55 Manual Street');
  await expect(page.getByText(/Provider unavailable/)).toBeVisible();
  await page.getByRole('button', { name: 'Lưu địa chỉ', exact: true }).click();
  await expect(page.getByText('55 Manual Street, Phường Ba Đình, Thành phố Hà Nội', { exact: true })).toBeVisible();
});

test('change password verifies current password and returns to login', async ({ page, request }, testInfo) => {
  const diagnostics = await authNavigationDiagnostics(page, testInfo);
  try {
    await login(page, 'buyer'); await page.goto('/profile/settings');
    const previous = await page.evaluate(() => JSON.parse(sessionStorage.getItem('mamihub-session')!) as { accessToken: string; refreshToken: string });
    const previousHeaders = { Authorization: `Bearer ${previous.accessToken}` };
    expect((await request.get(`${backend}/api/users/me`, { headers: previousHeaders })).status()).toBe(200);
    await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
    await page.getByLabel('Mật khẩu hiện tại').fill(fixture.password);
    await page.getByLabel('Mật khẩu mới', { exact: true }).fill(`${fixture.password}-changed`);
    await page.getByLabel('Xác nhận mật khẩu mới').fill(`${fixture.password}-changed`);
    const changed = page.waitForResponse(response => response.url().endsWith('/api/auth/change-password') && response.request().method() === 'PATCH');
    await page.getByRole('button', { name: 'Lưu mật khẩu mới', exact: true }).click();
    expect((await changed).status()).toBe(200);
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('heading', { name: 'Chào mừng trở lại', exact: true })).toBeVisible();
    await expect(page.getByLabel('Mật khẩu hiện tại')).toHaveCount(0);
    expect(await page.evaluate(() => sessionStorage.getItem('mamihub-session'))).toBeNull();
    expect((await request.get(`${backend}/api/users/me`, { headers: previousHeaders })).status()).toBe(401);
    expect((await request.post(`${backend}/api/auth/refresh`, { data: { token: previous.refreshToken } })).status()).toBe(401);
    expect((await request.post(`${backend}/api/auth/login`, { data: { email: fixture.users.buyer.email, password: fixture.password } })).status()).toBe(401);
    await expect(page).toHaveURL(/\/login$/);
    await diagnostics('password-change');
    await page.locator('#login-email').fill(fixture.users.buyer.email);
    await page.locator('#login-password').fill(`${fixture.password}-changed`);
    const signedIn = page.waitForResponse(response => response.url().endsWith('/api/auth/login') && response.request().method() === 'POST');
    await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
    expect((await signedIn).status()).toBe(200);
    await expect(page).toHaveURL(/4173\/$/);
    await page.goto('/profile/settings');
    await expect(page.getByRole('heading', { name: 'Cài đặt tài khoản', exact: true })).toBeVisible();
    await page.reload();
    await expect(page.getByRole('heading', { name: 'Cài đặt tài khoản', exact: true })).toBeVisible();
    await expect(page).toHaveURL(/\/profile\/settings$/);
  } finally { await diagnostics(); }
});
