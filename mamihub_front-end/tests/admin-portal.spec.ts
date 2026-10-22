import { test, expect, type Page } from '@playwright/test';

const admin = { id: 'admin', name: 'Mai Nguyễn', email: 'admin@example.test', role: 'ADMIN', joinedAt: '2026-01-01T00:00:00Z', suspended: false, listingCount: 0, orderCount: 0, reportCount: 0 };
const seller = { ...admin, id: 'seller', name: 'Thu Hà', email: 'seller@example.test', role: 'USER', listingCount: 3, orderCount: 2, reportCount: 1 };
const listing = { id: 'p1', name: 'Máy hút sữa Spectra S1', description: 'Máy còn tốt, đầy đủ thông tin và hình ảnh từ người bán.', images: [], price: 2300000, condition: 'GOOD', brand: 'Spectra', model: 'S1', listingType: 'SALE', status: 'PENDING', categoryId: 'pumps', categoryName: 'Máy hút sữa', sellerId: 'seller', seller, stock: 1, createdAt: '2026-10-07T08:00:00Z', location: 'Hà Nội', reportCount: 1 };
const report = { id: 'r1', reason: 'MISLEADING_INFORMATION', description: 'Thông tin tình trạng chưa chính xác.', reporter: seller, targetUser: null, product: { id: 'p1', name: listing.name, sellerId: 'seller' }, productId: 'p1', status: 'PENDING', createdAt: listing.createdAt };
const category = { id: 'pumps', name: 'Máy hút sữa', slug: 'may-hut-sua', hidden: false, listingCount: 8, sortOrder: 1 };
const order = { id: 'o1', buyer: seller, items: [{ productName: listing.name, sellerId: 'seller', quantity: 1, unitPrice: 2300000 }], status: 'PROCESSING', createdAt: listing.createdAt, paymentMethod: 'COD', totals: { total: 2330000, subtotal: 2300000, shipping: 30000 } };
const paginated = (items: unknown[]) => ({ items, total: items.length, page: 1, limit: 20 });
async function setup(page: Page, role = 'ADMIN') {
  await page.addInitScript(() => sessionStorage.setItem('mamihub-session', JSON.stringify({ accessToken: 'mock-access', refreshToken: 'mock-refresh' })));
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url()); const path = url.pathname;
    let body: unknown = [];
    if (path === '/api/users/me') body = { ...admin, role };
    else if (path === '/api/admin/stats') body = { users: 248, listings: 382, pendingListings: 14, orders: 96, pendingReports: 6 };
    else if (path === '/api/admin/dashboard') body = { listingTimeline: Array.from({ length: 14 }, (_, i) => ({ date: `2026-10-${String(i + 1).padStart(2, '0')}`, count: [2, 4, 1, 6, 4, 8, 3][i % 7] })), listingStatuses: [{ status: 'ACTIVE', count: 280 }, { status: 'PENDING', count: 14 }, { status: 'REJECTED', count: 20 }, { status: 'HIDDEN', count: 8 }], activities: [{ id: 'a', type: 'LISTING', title: `Tin đăng mới: ${listing.name}`, date: listing.createdAt, url: '/admin/listings/p1' }], timezone: 'UTC' };
    else if (path === '/api/admin/products') body = paginated([listing]);
    else if (path === '/api/admin/products/p1') body = listing;
    else if (path === '/api/admin/users') body = paginated([admin, seller]);
    else if (path.startsWith('/api/admin/users/')) body = path.endsWith('/admin') ? admin : seller;
    else if (path === '/api/admin/reports') body = paginated([report]);
    else if (path.startsWith('/api/admin/reports/')) body = { ...report, product: listing };
    else if (path === '/api/admin/audit-logs') body = paginated([]);
    else if (path === '/api/admin/categories') body = [category];
    else if (path === '/api/admin/orders') body = paginated([order]);
    else if (path === '/api/admin/orders/o1') body = order;
    else if (path === '/api/cart') body = { items: [], totals: {} };
    else if (['/api/products', '/api/users/me/products', '/api/orders'].includes(path)) body = paginated([]);
    await route.fulfill({ json: body });
  });
}
test('portal shell is separate, data is visible and marketplace navigation stays outside admin', async ({ page }, testInfo) => {
  await setup(page); const publicCalls: string[] = [];
  page.on('request', req => { const path = new URL(req.url()).pathname; if (['/api/cart', '/api/favorites', '/api/products', '/api/categories'].includes(path)) publicCalls.push(path); });
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(page.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible();
  await expect(page.getByText('248', { exact: true })).toBeVisible();
  await expect(page.locator('.mamihub-header')).toHaveCount(0);
  await expect(page.locator('footer')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Đăng bán', exact: true })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Khám phá', exact: true })).toHaveCount(0);
  expect(publicCalls).toEqual([]);
  await page.screenshot({ path: testInfo.outputPath('admin-dashboard-desktop.png'), fullPage: true });
  await page.getByRole('button', { name: 'Thu gọn thanh điều hướng' }).click();
  await expect(page.getByRole('button', { name: 'Mở rộng thanh điều hướng' })).toBeVisible();
  await page.getByRole('link', { name: 'Về MamiHub', exact: true }).click();
  await expect(page.locator('.mamihub-header')).toBeVisible();
});
test('listing filters go to backend and rejection requires a reason', async ({ page }) => {
  await setup(page); await page.goto('/admin/listings');
  await expect(page.getByRole('link', { name: listing.name, exact: true })).toBeVisible();
  const request = page.waitForRequest(req => req.url().includes('/admin/products?') && new URL(req.url()).searchParams.get('search') === 'Spectra');
  await page.getByRole('textbox', { name: 'Tìm tên sản phẩm' }).fill('Spectra'); await request;
  await page.getByRole('button', { name: `Từ chối tin ${listing.name}` }).click();
  await page.getByRole('button', { name: 'Từ chối tin', exact: true }).click();
  await expect(page.getByText('Chọn lý do từ chối.')).toBeVisible();
  await page.getByLabel('Lý do', { exact: true }).selectOption('Thông tin không đầy đủ');
  const patch = page.waitForRequest(req => req.method() === 'PATCH' && req.url().endsWith('/admin/products/p1'));
  await page.getByRole('button', { name: 'Từ chối tin', exact: true }).click();
  expect((await patch).postDataJSON()).toEqual({ status: 'REJECTED', reason: 'Thông tin không đầy đủ' });
});
test('listing status tabs persist in URL and survive reload', async ({ page }) => {
  await setup(page); await page.goto('/admin/listings/pending');
  await page.getByRole('button', { name: 'Đã duyệt', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/listings\?status=ACTIVE$/);
  await expect(page.getByRole('button', { name: 'Đã duyệt', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.getByLabel('Lọc trạng thái tin')).toHaveValue('ACTIVE');
});
test('an approved listing can be hidden from the table only after confirmation', async ({ page }) => {
  await setup(page); let hidden = false;
  await page.route('**/api/admin/products**', async route => {
    if (route.request().method() === 'PATCH') { hidden = true; await route.fulfill({ json: { ...listing, status: 'HIDDEN' } }); }
    else await route.fulfill({ json: paginated(hidden ? [] : [{ ...listing, status: 'ACTIVE' }]) });
  });
  await page.goto('/admin/listings?status=ACTIVE');
  await page.getByRole('button', { name: `Ẩn tin ${listing.name}`, exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  expect(hidden).toBe(false);
  const patch = page.waitForRequest(req => req.method() === 'PATCH' && req.url().endsWith('/admin/products/p1'));
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  expect((await patch).postDataJSON()).toEqual({ status: 'HIDDEN' });
  await expect(page.getByRole('link', { name: listing.name, exact: true })).toHaveCount(0);
});
test('user menu prevents locking admins and confirms locking a user', async ({ page }) => {
  await setup(page); await page.goto('/admin/users');
  await page.getByRole('button', { name: `Thao tác tài khoản ${admin.name}` }).click();
  await expect(page.getByRole('menuitem', { name: 'Khóa tài khoản' })).toBeDisabled();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: `Thao tác tài khoản ${seller.name}` }).click();
  await page.getByRole('menuitem', { name: 'Khóa tài khoản' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByLabel('Lý do quản trị').fill('Vi phạm quy định đã xác minh');
  const patch = page.waitForRequest(req => req.method() === 'PATCH' && req.url().endsWith('/admin/users/seller'));
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click();
  expect((await patch).postDataJSON()).toEqual({ suspended: true, reason: 'Vi phạm quy định đã xác minh' });
});
test('detail routes, orders, categories and processing report use existing admin APIs', async ({ page }) => {
  await setup(page);
  for (const [route, heading] of [['/admin/listings/p1', 'Chi tiết tin đăng'], ['/admin/users/seller', 'Chi tiết người dùng'], ['/admin/orders', 'Quản lý đơn hàng'], ['/admin/orders/o1', 'Đơn hàng #o1'], ['/admin/categories', 'Quản lý danh mục'], ['/admin/settings', 'Cài đặt']]) {
    await page.goto(route); await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    await expect(page.locator('.mamihub-header')).toHaveCount(0);
  }
  await page.goto('/admin/categories'); await page.getByRole('button', { name: 'Thêm danh mục' }).click();
  await page.getByLabel('Tên danh mục', { exact: true }).fill('Đồ chơi'); await page.getByLabel('Đường dẫn', { exact: true }).fill('do-choi'); await page.getByLabel('Thứ tự hiển thị', { exact: true }).fill('3');
  const create = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith('/admin/categories'));
  await page.getByRole('button', { name: 'Lưu danh mục' }).click(); expect((await create).postDataJSON()).toMatchObject({ name: 'Đồ chơi', slug: 'do-choi', sortOrder: 3 });
  await page.goto('/admin/reports'); await page.getByRole('link', { name: 'Xem', exact: true }).click();
  const reportPatch = page.waitForRequest(req => req.method() === 'PATCH' && req.url().endsWith('/admin/reports/r1'));
  await page.getByRole('button', { name: 'Đánh dấu đang xử lý', exact: true }).click(); expect((await reportPatch).postDataJSON()).toEqual({ status: 'PROCESSING' });
});
test('mobile drawer navigates and tables scroll without stretching the page', async ({ page }, testInfo) => {
  await setup(page); await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/admin/dashboard');
  await expect(page.getByRole('heading', { name: 'Tổng quan', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Mở điều hướng quản trị' }).click();
  await page.getByRole('navigation', { name: 'Điều hướng quản trị' }).getByRole('link', { name: 'Tin đăng', exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/listings$/);
  await expect(page.getByRole('heading', { name: 'Quản lý tin đăng' })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath('admin-listings-mobile.png'), fullPage: true });
});
test('non-admin cannot render any protected admin route or query management endpoints', async ({ page }) => {
  await setup(page, 'USER'); let calls = 0; page.on('request', req => { if (req.url().includes('/api/admin/')) calls++; });
  for (const path of ['/admin/dashboard', '/admin/listings/p1', '/admin/users/seller', '/admin/orders', '/admin/reports', '/admin/reports/r1', '/admin/categories', '/admin/coupons', '/admin/coupons/new', '/admin/audit-logs', '/admin/settings']) {
    await page.goto(path); await expect(page).toHaveURL(/\/unauthorized$/); await expect(page.getByRole('navigation', { name: 'Điều hướng quản trị' })).toHaveCount(0);
  }
  expect(calls).toBe(0);
});
