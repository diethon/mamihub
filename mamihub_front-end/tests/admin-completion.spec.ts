import { test, expect, type Page } from '@playwright/test';
const coupon = { id: 'c1', code: 'MAMI20', name: 'Ưu đãi tháng 10', sourceType: 'PLATFORM', discountType: 'PERCENTAGE', discountValue: 20, maxDiscountAmount: 100000, minOrderAmount: 300000, usageLimit: 100, usageLimitPerUser: 1, usedCount: 37, targetType: 'ALL_USERS', startAt: '2026-10-01T00:00:00Z', endAt: '2026-11-01T00:00:00Z', status: 'ACTIVE', scope: 'GLOBAL' };
const user = { id: 'admin', role: 'ADMIN', name: 'Mai Nguyễn', email: 'admin@example.test', joinedAt: '2026-01-01T00:00:00Z', suspended: false, listingCount: 1, orderCount: 1, reportCount: 0 };
const pageData = (items: unknown[], total = items.length) => ({ items, total, page: 1, limit: 20 });
async function setup(page: Page) {
  await page.addInitScript(() => sessionStorage.setItem('mamihub-session', JSON.stringify({ accessToken: 'mock-access', refreshToken: 'mock-refresh' })));
  await page.route('**/api/**', async route => {
    const url = new URL(route.request().url()); let body: unknown = [];
    if (url.pathname === '/api/users/me') body = user;
    else if (url.pathname === '/api/admin/stats') body = { users: 10, listings: 12, pendingListings: 1, orders: 2, pendingReports: 1 };
    else if (url.pathname === '/api/admin/coupons') body = route.request().method() === 'POST' ? coupon : pageData([coupon, ...['SCHEDULED', 'EXPIRED', 'DISABLED', 'DRAFT'].map(status => ({ ...coupon, id: status, code: status, usedCount: 0, status }))], 50);
    else if (url.pathname.startsWith('/api/admin/coupons/')) body = coupon;
    else if (url.pathname === '/api/admin/audit-logs') body = pageData([{ id: 'log', actorId: 'admin', actorName: user.name, action: 'APPROVE_LISTING', targetType: 'LISTING', targetId: 'p1', targetName: 'Xe đẩy', reason: 'Đủ thông tin', createdAt: '2026-10-07T14:00:00Z' }]);
    else if (url.pathname === '/api/admin/users') body = pageData([user]);
    else if (url.pathname.startsWith('/api/admin/users/')) body = user;
    else if (url.pathname === '/api/admin/categories') body = [{ id: 'cat', name: 'Đồ chơi', slug: 'do-choi', hidden: false, sortOrder: 1, listingCount: 3 }, { id: 'test', name: 'E2E test category', slug: 'e2e', hidden: false, sortOrder: 2, listingCount: 0 }];
    else if (url.pathname === '/api/admin/products' || url.pathname === '/api/admin/reports') body = pageData([]);
    await route.fulfill({ json: body });
  });
}
test.skip('[LEGACY-OUT-OF-SCOPE] coupon statuses, filters and pagination persist through reload', async ({ page }) => {
  await setup(page); await page.goto('/admin/coupons');
  await expect(page.getByRole('heading', { name: 'Mã giảm giá', exact: true })).toBeVisible();
  await expect(page.locator('tbody')).toContainText('Đang hoạt động'); await expect(page.locator('tbody')).toContainText('Sắp diễn ra'); await expect(page.locator('tbody')).toContainText('Hết hạn'); await expect(page.locator('tbody')).toContainText('Đã tắt');
  await page.getByLabel('Tìm mã giảm giá').fill('mami'); await expect(page).toHaveURL(/search=mami/);
  await page.getByRole('button', { name: 'Đang hoạt động', exact: true }).click(); await expect(page).toHaveURL(/status=ACTIVE/);
  await page.getByRole('button', { name: 'Sau', exact: true }).click(); await expect(page).toHaveURL(/page=2/);
  await page.reload(); await expect(page.getByLabel('Tìm mã giảm giá')).toHaveValue('mami');
  await expect(page.getByRole('button', { name: 'Đang hoạt động', exact: true })).toHaveAttribute('aria-pressed', 'true');
});
test.skip('[LEGACY-OUT-OF-SCOPE] coupon create validates percentage and dates, sends normalized numbers and updates preview', async ({ page }, testInfo) => {
  await setup(page); await page.goto('/admin/coupons/new');
  await page.getByLabel('Tên chương trình', { exact: true }).fill('Ưu đãi tháng 10'); await page.getByRole('textbox', { name: 'Mã giảm giá', exact: true }).fill('mami20');
  await expect(page.getByRole('textbox', { name: 'Mã giảm giá', exact: true })).toHaveValue('MAMI20');
  await page.getByLabel('Phần trăm giảm', { exact: true }).fill('120'); await page.getByRole('button', { name: 'Lưu mã giảm giá' }).click(); await expect(page.getByText('Phần trăm giảm từ 1 đến 100.')).toBeVisible();
  await page.getByLabel('Phần trăm giảm', { exact: true }).fill('20'); await page.getByLabel('Kết thúc', { exact: true }).fill('2020-01-01T00:00'); await page.getByRole('button', { name: 'Lưu mã giảm giá' }).click(); await expect(page.getByText('Kết thúc phải sau thời gian bắt đầu.')).toBeVisible();
  await page.getByLabel('Bắt đầu', { exact: true }).fill('2026-10-01T00:00'); await page.getByLabel('Kết thúc', { exact: true }).fill('2026-11-01T00:00');
  await page.getByLabel('Tổng lượt sử dụng', { exact: true }).fill('');
  await expect(page.getByRole('complementary', { name: 'Xem trước mã giảm giá' })).toContainText('MAMI20'); await expect(page.getByRole('complementary', { name: 'Xem trước mã giảm giá' })).toContainText('Tối đa 100.000đ');
  await page.screenshot({ path: testInfo.outputPath('coupon-form-desktop.png'), fullPage: true });
  const request = page.waitForRequest(req => req.method() === 'POST' && req.url().endsWith('/admin/coupons'));
  await page.getByRole('button', { name: 'Lưu mã giảm giá' }).click();
  expect((await request).postDataJSON()).toMatchObject({ code: 'MAMI20', sourceType: 'PLATFORM', discountValue: 20, maxDiscountAmount: 100000, minOrderAmount: 300000, usageLimit: null });
  await expect(page).toHaveURL(/\/admin\/coupons$/);
});
test.skip('[LEGACY-OUT-OF-SCOPE] used coupons lock financial inputs and only submit safe metadata', async ({ page }) => {
  await setup(page); await page.goto('/admin/coupons/c1/edit');
  await expect(page.getByLabel('Phần trăm giảm', { exact: true })).toBeDisabled();
  await page.getByLabel('Tên chương trình', { exact: true }).fill('Tên mới');
  const request = page.waitForRequest(req => req.method() === 'PATCH' && req.url().endsWith('/admin/coupons/c1'));
  await page.getByRole('button', { name: 'Lưu mã giảm giá' }).click(); expect((await request).postDataJSON()).toEqual({ name: 'Tên mới', status: 'ACTIVE' });
});
test.skip('[LEGACY-OUT-OF-SCOPE] disable coupon requires confirmation and uses actual endpoint', async ({ page }) => {
  await setup(page); await page.goto('/admin/coupons'); await page.getByRole('button', { name: 'Thao tác mã MAMI20' }).click(); await page.getByRole('menuitem', { name: 'Tắt mã giảm giá' }).click();
  await expect(page.getByRole('dialog')).toContainText('MAMI20'); const request = page.waitForRequest(req => req.method() === 'PATCH' && req.url().endsWith('/admin/coupons/c1'));
  await page.getByRole('button', { name: 'Xác nhận', exact: true }).click(); expect((await request).postDataJSON()).toEqual({ status: 'DISABLED' });
});
test('audit log and user management history show verified metadata', async ({ page }) => {
  await setup(page); await page.goto('/admin/audit-logs'); await expect(page.locator('tbody')).toContainText('Duyệt tin đăng'); await expect(page.locator('tbody')).toContainText('Mai Nguyễn');
  await page.getByLabel('Hành động quản trị', { exact: true }).selectOption('LOCK_USER'); await expect(page).toHaveURL(/action=LOCK_USER/);
  await page.goto('/admin/users/admin'); await page.getByRole('button', { name: 'Lịch sử quản trị', exact: true }).click(); await expect(page.getByText('Đủ thông tin')).toBeVisible();
});
test('coupon admin routes and navigation are unavailable without background coupon requests', async ({ page }) => {
  await setup(page); const couponRequests: string[] = [];
  page.on('request', request => { if (new URL(request.url()).pathname.startsWith('/api/admin/coupons')) couponRequests.push(request.url()); });
  for (const path of ['/admin/coupons', '/admin/coupons/new', '/admin/coupons/c1/edit']) {
    await page.goto(path);
    await expect(page.getByRole('link', { name: 'Mã giảm giá', exact: true })).toHaveCount(0);
    await expect(page.getByRole('textbox', { name: 'Mã giảm giá', exact: true })).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Lưu mã giảm giá', exact: true })).toHaveCount(0);
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Mở điều hướng quản trị' }).click();
  await expect(page.getByRole('link', { name: 'Mã giảm giá', exact: true })).toHaveCount(0);
  expect(couponRequests).toEqual([]);
});
test('category search distinguishes test content and disable action asks for confirmation', async ({ page }) => {
  await setup(page); await page.goto('/admin/categories'); await expect(page.getByText('Dữ liệu kiểm thử')).toBeVisible();
  await page.getByLabel('Tìm danh mục', { exact: true }).fill('Đồ chơi'); await expect(page.locator('tbody')).not.toContainText('E2E');
  await page.getByRole('button', { name: 'Thao tác danh mục Đồ chơi' }).click(); await page.getByRole('menuitem', { name: 'Ngừng hiển thị' }).click(); await expect(page.getByRole('dialog')).toContainText('Đồ chơi');
});
test.skip('[LEGACY-OUT-OF-SCOPE] coupon loading, empty and error states remain usable', async ({ page }) => {
  await setup(page); let release: () => void = () => {}; const wait = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/admin/coupons?*', async route => { await wait; await route.fulfill({ json: pageData([]) }); });
  await page.goto('/admin/coupons'); await expect(page.getByRole('status', { name: 'Đang tải dữ liệu quản trị' })).toBeVisible(); release(); await expect(page.getByText('Chưa có dữ liệu', { exact: true })).toBeVisible();
  await page.unroute('**/api/admin/coupons?*'); await page.route('**/api/admin/coupons?*', route => route.fulfill({ status: 500, json: { message: 'private backend stack' } })); await page.reload();
  await expect(page.getByRole('alert')).toContainText('Không thể tải dữ liệu quản trị'); await expect(page.locator('body')).not.toContainText('private backend stack');
});
test('new sections fit mobile and retain existing drawer navigation', async ({ page }, testInfo) => {
  await setup(page); await page.setViewportSize({ width: 390, height: 844 }); await page.goto('/admin/audit-logs');
  await expect(page.getByRole('heading', { name: 'Nhật ký quản trị', exact: true })).toBeVisible(); expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Mở điều hướng quản trị' }).click(); await page.getByRole('link', { name: 'Nhật ký quản trị', exact: true }).click(); await expect(page).toHaveURL(/\/admin\/audit-logs$/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true); await page.screenshot({ path: testInfo.outputPath('audit-mobile.png'), fullPage: true });
});
test('order detail displays immutable coupon snapshot and supported timeline states', async ({ page }) => {
  await setup(page);
  await page.route('**/api/admin/orders/o1', route => route.fulfill({ json: { id: 'o1', userId: 'admin', buyer: user, createdAt: '2026-10-07T12:00:00Z', status: 'PROCESSING', paymentMethod: 'COD', couponCode: 'MAMI50', discountAmount: 50000, address: { recipientName: 'Mai', phone: '0900000000', address: 'Địa chỉ nhận hàng' }, items: [{ productName: 'Xe đẩy', sellerId: 'seller', quantity: 1, unitPrice: 500000 }], totals: { subtotal: 500000, shipping: 30000, voucherDiscount: 50000, total: 480000 } } }));
  await page.goto('/admin/orders/o1'); await expect(page.getByRole('heading', { name: 'Thanh toán', exact: true })).toBeVisible();
  await expect(page.getByText('Mã MAMI50')).toBeVisible(); await expect(page.getByText('−50.000đ')).toBeVisible(); await expect(page.getByText('480.000đ')).toBeVisible();
  await expect(page.getByText('Điện thoại nhận hàng: 0900000000')).toHaveCount(0);
  await expect(page.locator('main')).not.toContainText(user.email);
  await expect(page.getByText('Thông tin giao nhận riêng tư không hiển thị tại đây.')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Tiến trình đơn hàng' })).toBeVisible();
  await expect(page.locator('main')).not.toContainText('Đang giao');
});
test('resolving a report requires confirmation and settings validates password confirmation', async ({ page }) => {
  await setup(page);
  await page.route('**/api/admin/reports/r1', route => route.fulfill({ json: { id: 'r1', reporter: user, product: null, targetUser: { ...user, id: 'seller', role: 'USER' }, reason: 'SPAM', description: 'Nội dung báo cáo', status: 'PENDING', createdAt: '2026-10-07T12:00:00Z' } }));
  await page.goto('/admin/reports/r1'); await page.getByRole('button', { name: 'Đã giải quyết', exact: true }).click();
  await expect(page.getByRole('dialog')).toContainText('Báo cáo này sẽ được đóng'); await page.getByRole('button', { name: 'Hủy', exact: true }).click();
  await page.goto('/admin/settings'); await page.getByLabel('Mật khẩu hiện tại', { exact: true }).fill('mock-only-password'); await page.getByLabel('Mật khẩu mới', { exact: true }).fill('new-mock-password'); await page.getByLabel('Xác nhận mật khẩu mới', { exact: true }).fill('different');
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click(); await expect(page.getByText('Mật khẩu xác nhận không khớp.')).toBeVisible();
});
