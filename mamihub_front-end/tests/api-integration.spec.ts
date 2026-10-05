import { test, expect, type Page, type APIRequestContext } from '@playwright/test';
interface Fixture { prefix: string; password: string; users: Record<'buyer' | 'seller' | 'admin', { id: string; email: string }>; categoryId: string; saleId: string; freeId: string; chatId: string; addressId: string }
const backend = 'http://127.0.0.1:3100';
let fixture: Fixture;
async function login(page: Page, name: 'buyer' | 'seller' | 'admin') {
  await page.goto('/login');
  await page.getByLabel('Email', { exact: true }).fill(fixture.users[name].email);
  await page.locator('#login-password').fill(fixture.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/4173\/$/);
}
async function token(request: APIRequestContext, name: 'buyer' | 'seller' | 'admin') {
  const response = await request.get(`${backend}/__test__/token/${name}`);
  expect(response.status()).toBe(200);
  return (await response.json() as { accessToken: string }).accessToken;
}
test.beforeAll(async ({ request }) => { fixture = await (await request.get(`${backend}/__test__/fixture`)).json() as Fixture; });
test.afterAll(async ({ request }, testInfo) => {
  // A failed test restarts the worker; retain the server-owned fixture for the
  // remaining tests, then clean it after the final test (including failures).
  if (!['passed', 'skipped'].includes(testInfo.status) && !testInfo.title.startsWith('change password')) return;
  expect((await request.post(`${backend}/__test__/cleanup`)).ok()).toBeTruthy();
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
  await expect(page.getByText('130.000', { exact: false }).first()).toBeVisible();
  await page.getByRole('button', { name: /Đặt hàng|Hoàn tất|Thanh toán/ }).last().click();
  await expect(page).toHaveURL(/\/orders\/[^/]+$/);
  await expect(page.getByText(`${fixture.prefix}-sale`, { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByText(`${fixture.prefix}-sale`, { exact: true })).toBeVisible();
  for (const width of [390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(page.getByRole('heading', { name: 'Chi tiết đơn hàng', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBeTruthy();
    await page.screenshot({ path: `.cache/redesign/order-detail-${width}.png` });
  }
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
  await expect(page.getByRole('heading', { name: /Quản trị Mamihub/ })).toBeVisible();
});
test('registration verifies emailed code and password reset uses a one-use token', async ({ page, request }) => {
  const email = `${fixture.prefix}-register@example.com`;
  await page.goto('/register?returnTo=%2Flistings%2Fnew');
  await page.locator('#register-name').fill('Browser New User');
  await page.locator('#register-email').fill(email);
  await page.locator('#register-password').fill(fixture.password);
  await page.locator('#register-confirm-password').fill(fixture.password);
  await page.getByRole('button', { name: 'Tạo tài khoản', exact: true }).click();
  await expect(page).toHaveURL(/\/verify-otp\?email=/);
  const message = await (await request.get(`${backend}/__test__/mail/${encodeURIComponent(email)}`)).json() as { code: string };
  await page.getByLabel('Mã xác minh').fill(message.code);
  await page.getByRole('button', { name: 'Xác minh email', exact: true }).click();
  await expect(page).toHaveURL(/\/login\?returnTo=%2Flistings%2Fnew$/);
  await page.getByLabel('Email', { exact: true }).fill(email);
  await page.locator('#login-password').fill(fixture.password);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/listings\/new$/);
  expect((await request.post(`${backend}/api/auth/forgot-password`, { data: { email } })).status()).toBe(200);
  const reset = await (await request.get(`${backend}/__test__/mail/${encodeURIComponent(email)}`)).json() as { token: string };
  await page.goto(`/verify-otp?recovery=1&token=${reset.token}`);
  await page.locator('#reset-password').fill(`${fixture.password}-new`);
  await page.locator('#reset-confirmation').fill(`${fixture.password}-new`);
  await page.getByRole('button', { name: 'Lưu mật khẩu mới', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect((await request.post(`${backend}/api/auth/reset-password`, { data: { token: reset.token, password: fixture.password } })).status()).toBe(400);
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
  await page.goto('/admin');
  const card = page.locator('article').filter({ hasText: `${fixture.prefix}-new-listing` });
  await card.getByRole('button', { name: 'Duyệt', exact: true }).click();
  await expect(card).toHaveCount(0);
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
  await expect(page.getByRole('heading', { name: /Giỏ hàng của mẹ/ })).toBeVisible();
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
  await page.getByLabel(/^Mô tả chi tiết sản phẩm/).fill('Updated listing description; existing owned images must be preserved.');
  await page.getByLabel('T\u1ec9nh / Th\u00e0nh ph\u1ed1', { exact: true }).selectOption('01');
  await page.getByLabel('Ph\u01b0\u1eddng / X\u00e3', { exact: true }).selectOption('00004');
  await page.locator('#btn-submit').click();
  await expect(page).toHaveURL(/\/profile$/);
  const admin = await token(request, 'admin');
  const headers = { Authorization: `Bearer ${admin}` };
  const reason = 'Please add a clearer condition description.';
  expect((await request.patch(`${backend}/api/admin/products/${fixture.saleId}`, { headers, data: { status: 'REJECTED', reason } })).status()).toBe(200);
  await page.reload();
  await page.getByRole('navigation', { name: 'Tài khoản Mamihub' }).getByRole('link', { name: 'Tin của tôi', exact: true }).click();
  await expect(page.getByText(`Lý do từ chối: ${reason}`)).toBeVisible();
  const article = page.locator('article').filter({ hasText: `${fixture.prefix}-sale` });
  await article.getByRole('button', { name: 'Sửa tin', exact: true }).click();
  await expect(page.getByLabel(/^Mô tả chi tiết sản phẩm/)).toHaveValue('Updated listing description; existing owned images must be preserved.');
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
  expect((await request.post(`${backend}/api/reports`, { headers: { Authorization: `Bearer ${buyer}` }, data: { productId: fixture.freeId, reason: 'OTHER', description: `${fixture.prefix}-report` } })).status()).toBe(201);
  // Establish the moderation fixture even when this journey is run in isolation.
  const seller = await token(request, 'seller');
  expect((await request.patch(`${backend}/api/products/${fixture.saleId}`, { headers: { Authorization: `Bearer ${seller}` }, data: { name: `${fixture.prefix}-sale` } })).status()).toBe(200);
  await authenticate(page, request, 'admin');
  await page.goto('/admin');
  await page.locator('article').filter({ hasText: `${fixture.prefix}-sale` }).getByRole('button', { name: 'Xem tin', exact: true }).click();
  await expect(page.getByRole('dialog').getByRole('heading', { name: `${fixture.prefix}-sale`, exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.getByRole('navigation', { name: 'Quản lý', exact: true }).getByRole('button', { name: 'Danh mục', exact: true }).click();
  await page.getByLabel('Tên danh mục').fill(`${fixture.prefix}-category`);
  await page.getByLabel('Slug', { exact: true }).fill(`${fixture.prefix}-managed`);
  await page.getByRole('button', { name: 'Thêm danh mục', exact: true }).click();
  const category = page.locator('article').filter({ hasText: `${fixture.prefix}-category` });
  await expect(category).toBeVisible();
  await category.getByRole('button', { name: 'Ẩn', exact: true }).click();
  await expect(category.getByText(/Đã ẩn/)).toBeVisible();
  await page.getByRole('button', { name: 'Báo cáo', exact: true }).click();
  const report = page.locator('article').filter({ hasText: `${fixture.prefix}-report` });
  await report.getByRole('button', { name: 'Đã xem xét', exact: true }).click();
  await expect(report.getByText(/REVIEWED/)).toBeVisible();
  await page.getByRole('button', { name: 'Tài khoản', exact: true }).click();
  const user = page.getByRole('row').filter({ hasText: fixture.users.buyer.email });
  await user.getByRole('button', { name: 'Khóa', exact: true }).click();
  await expect(user.getByText('Đã khóa', { exact: true })).toBeVisible();
  await user.getByRole('button', { name: 'Mở khóa', exact: true }).click();
  await expect(user.getByText('Hoạt động', { exact: true })).toBeVisible();
});

test('owner completes free giveaway and it stops accepting new requests', async ({ page, request }) => {
  await authenticate(page, request, 'seller');
  await page.goto('/exchanges');
  const item = page.locator('article').filter({ hasText: `${fixture.prefix}-free` });
  await item.getByRole('button', { name: 'Xác nhận đã trao đồ' }).click();
  await expect(item.getByText(/Đã trao đồ/)).toBeVisible();
  expect((await request.get(`${backend}/api/products/${fixture.freeId}`)).status()).toBe(404);
  const buyer = await token(request, 'buyer');
  expect((await request.post(`${backend}/api/exchanges`, { headers: { Authorization: `Bearer ${buyer}` }, data: { productId: fixture.freeId } })).status()).toBe(404);
});

test('product chat delivers realtime, persists after reload and updates unread/read at 390px', async ({ page, request, browser }, testInfo) => {
  await authenticate(page, request, 'buyer');
  await page.goto(`/products/${fixture.chatId}`);
  await page.locator('[data-demo-action="chat"]').click();
  await expect(page).toHaveURL(/\/messages\/[^/]+$/);
  await expect(page.getByText('Đã kết nối', { exact: true })).toBeVisible();
  const id = page.url().split('/').at(-1);
  const context = await browser.newContext({ baseURL: 'http://127.0.0.1:4173', viewport: { width: 390, height: 844 } });
  try {
    const receiver = await context.newPage();
    await authenticate(receiver, request, 'seller');
    await receiver.goto('/messages');
    await expect(receiver.getByText('Đã kết nối', { exact: true })).toHaveCount(0);
    await page.getByLabel('Nội dung tin nhắn').fill('Hello from buyer <script>alert(1)</script>');
    await page.getByRole('button', { name: 'Gửi tin nhắn', exact: true }).click();
    await expect(receiver.getByRole('link', { name: /Tin nhắn, 1 chưa đọc/ })).toBeVisible();
    await receiver.getByRole('link', { name: /Hello from buyer/ }).click();
    await expect(receiver.getByText('Hello from buyer <script>alert(1)</script>', { exact: true }).last()).toBeVisible();
    await expect(receiver.getByText('Đã kết nối', { exact: true })).toBeVisible();
    await receiver.getByLabel('Nội dung tin nhắn').fill('Seller realtime reply');
    await receiver.getByRole('button', { name: 'Gửi tin nhắn', exact: true }).click();
    await expect(page.getByText('Seller realtime reply', { exact: true }).last()).toBeVisible();
    await page.reload();
    await expect(page.getByText('Seller realtime reply', { exact: true }).last()).toBeVisible();
    const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jD1EAAAAASUVORK5CYII=', 'base64');
    await page.getByLabel('Chọn ảnh gửi').setInputFiles({ name: 'chat.png', mimeType: 'image/png', buffer: png });
    await expect(receiver.getByRole('img', { name: 'Ảnh trong tin nhắn' })).toBeVisible();
    await page.route(`**/api/chat/conversations/${id}/messages`, route => route.request().method() === 'POST' ? route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({message:'Retry fixture failure'}) }) : route.continue());
    await page.getByLabel('Nội dung tin nhắn').fill('Message after retry');
    await page.getByRole('button', { name: 'Gửi tin nhắn', exact: true }).click();
    await expect(page.getByText('Gửi thất bại', {exact:true})).toBeVisible();
    await page.unroute(`**/api/chat/conversations/${id}/messages`);
    await page.getByRole('button', {name:'Gửi lại',exact:true}).click();
    await expect(receiver.getByText('Message after retry', {exact:true}).last()).toBeVisible();
    await expect(page.getByText('Gửi thất bại', {exact:true})).toHaveCount(0);
    const seller = await token(request, 'seller');
    await expect.poll(async () => {
      const state = await (await request.get(`${backend}/api/chat/conversations/${id}`, { headers: { Authorization: `Bearer ${seller}` } })).json() as { unreadCount: number };
      return state.unreadCount;
    }).toBe(0);
    expect(await receiver.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
    await receiver.screenshot({ path: testInfo.outputPath('mobile-chat.png'), fullPage: true });
    await page.goto(`/products/${fixture.chatId}`); await page.locator('[data-demo-action="chat"]').click();
    await expect(page).toHaveURL(new RegExp(`/messages/${id}$`));
  } finally { await context.close(); }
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

test('change password verifies current password and returns to login', async ({ page, request }) => {
  await authenticate(page, request, 'buyer'); await page.goto('/profile/settings');
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
  await page.getByLabel('Mật khẩu hiện tại').fill(fixture.password);
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill(`${fixture.password}-changed`);
  await page.getByLabel('Xác nhận mật khẩu mới').fill(`${fixture.password}-changed`);
  await page.getByRole('button', { name: 'Lưu mật khẩu mới', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
});
