import { test, expect, type Page } from '@playwright/test';

async function setup(page: Page, role: 'USER' | 'ADMIN', hasPassword = true) {
  const user = { id: 'test-account', name: 'Tài khoản kiểm thử', role, joinedAt: '2026-01-01', location: 'Hà Nội', email: 'account@example.test', emailVerified: true, hasPassword };
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    let body: unknown = [];
    if (path === '/api/auth/login') body = { accessToken: 'mock-access', refreshToken: 'mock-refresh', user };
    else if (path === '/api/users/me') body = user;
    else if (path === '/api/admin/dashboard') body = { listingTimeline: [], listingStatuses: [], activities: [], timezone: 'UTC' };
    else if (path === '/api/admin/stats') body = { users: 2, listings: 3, pendingListings: 1, orders: 0, pendingReports: 0 };
    else if (path === '/api/cart') body = { items: [], totals: { subtotal: 0, total: 0, shipping: 0 } };
    else if (path === '/api/chat/unread') body = { unreadCount: 0 };
    else if (['/api/products', '/api/users/me/products', '/api/orders', '/api/admin/products', '/api/admin/users', '/api/admin/reports'].includes(path)) body = { items: [], total: 0, page: 1, limit: 20 };
    await route.fulfill({ json: body });
  });
}
async function login(page: Page, url = '/login') {
  await page.goto(url);
  await page.locator('#login-email').fill('account@example.test');
  await page.locator('#login-password').fill('mock-password');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
}

test('admin login defaults to admin dashboard and has a visible management link', async ({ page }) => {
  await setup(page, 'ADMIN');
  await login(page);
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(page.getByRole('navigation', { name: 'Điều hướng quản trị' }).getByRole('link', { name: 'Tổng quan', exact: true })).toBeVisible();
  expect(await page.evaluate(() => Object.keys(JSON.parse(sessionStorage.getItem('mamihub-session') ?? '{}')).sort())).toEqual(['accessToken', 'refreshToken']);
  await page.reload();
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await expect(page.getByText('Không có quyền truy cập quản trị')).toHaveCount(0);
});
test('normal user stays on marketplace and cannot open admin dashboard', async ({ page }) => {
  await setup(page, 'USER');
  await login(page);
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('link', { name: 'Quản trị', exact: true })).toHaveCount(0);
  await page.goto('/admin');
  await expect(page.getByRole('heading', { name: 'Không có quyền truy cập quản trị' })).toBeVisible();
});

test('successful refresh with a downgraded server role removes admin UI without logout or reload', async ({ page }) => {
  await setup(page, 'ADMIN');
  let role = 'ADMIN';
  const user = () => ({ id: 'test-account', name: 'Tài khoản kiểm thử', role, joinedAt: '2026-01-01' });
  await page.route('**/api/users/me', route => route.fulfill({ json: user() }));
  await page.route('**/api/auth/refresh', route => { role = 'USER'; return route.fulfill({ json: { accessToken: 'user-access', refreshToken: 'user-refresh', user: user() } }); });
  await page.route('**/api/seller/orders?*', route => route.request().headers().authorization === 'Bearer user-access'
    ? route.fulfill({ json: { items: [], total: 0, page: 1, limit: 12 } })
    : route.fulfill({ status: 401, json: { message: 'Expired access' } }));
  await login(page); await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.getByRole('link', { name: 'Về Mamihub', exact: true }).click();
  await page.getByRole('button', { name: 'Menu tài khoản', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Đơn đang bán', exact: true }).click();
  await expect(page).toHaveURL(/\/profile\?tab=orders$/);
  await expect(page.getByRole('link', { name: 'Quản trị', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Menu tài khoản', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Menu tài khoản', exact: true }).click();
  await expect(page.getByRole('menuitem', { name: 'Quản trị', exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => JSON.parse(sessionStorage.getItem('mamihub-session')!).accessToken)).toBe('user-access');
});
test('admin preserves explicit local destination after login', async ({ page }) => {
  await setup(page, 'ADMIN');
  await login(page, '/login?returnTo=%2Flistings%2Fnew');
  await expect(page).toHaveURL(/\/listings\/new$/);
});
test('admin has management navigation on mobile too', async ({ page }) => {
  await setup(page, 'ADMIN');
  await page.setViewportSize({ width: 390, height: 844 });
  await login(page);
  await expect(page).toHaveURL(/\/admin\/dashboard$/);
  await page.getByRole('button', { name: 'Mở điều hướng quản trị' }).click();
  await expect(page.getByRole('navigation', { name: 'Điều hướng quản trị' }).getByRole('link', { name: 'Tổng quan', exact: true })).toBeVisible();
});

test('verified user bypasses verification and password recovery remains available', async ({ page }) => {
  await setup(page, 'USER');
  await page.goto('/login');
  await expect(page.getByRole('link', { name: 'Xác minh email hoặc gửi lại mã' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Đặt mật khẩu qua email' })).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Quên mật khẩu?' })).toBeVisible();
  await login(page);
  await page.goto('/verify-otp?returnTo=%2Fprofile');
  await expect(page).toHaveURL(/\/profile$/);
  await page.goto('/reset-password?token=mock-reset');
  await expect(page.getByRole('heading', { name: 'Đặt mật khẩu mới' })).toBeVisible();
});

test('unverified password login opens verification, resends explicitly and preserves destination after verification', async ({ page }) => {
  await setup(page, 'USER');
  let verified = false;
  let resent = 0;
  await page.route('**/api/auth/login', route => route.fulfill(verified
    ? { json: { accessToken: 'mock-access', refreshToken: 'mock-refresh', user: { id: 'test-account', name: 'Test', role: 'USER', joinedAt: '2026-01-01', emailVerified: true } } }
    : { status: 401, json: { statusCode: 401, code: 'EMAIL_NOT_VERIFIED', message: 'Vui lòng xác minh email để đăng nhập.' } }));
  await page.route('**/api/auth/resend-verification', route => { resent++; return route.fulfill({ json: { message: 'Request received' } }); });
  await page.route('**/api/auth/verify-email', route => { verified = true; return route.fulfill({ json: { message: 'Email verified' } }); });
  await login(page, '/login?returnTo=%2Flistings%2Fnew');
  await expect(page).toHaveURL(/\/verify-otp\?/);
  await expect(page.locator('#verify-email')).toHaveValue('account@example.test');
  expect(resent).toBe(0);
  expect(await page.evaluate(() => sessionStorage.getItem('mamihub-session'))).toBeNull();
  await page.getByRole('button', { name: 'Gửi lại mã', exact: true }).click();
  await expect.poll(() => resent).toBe(1);
  await page.locator('#email-code').fill('123456');
  await page.getByRole('button', { name: 'Xác minh email', exact: true }).click();
  await expect(page).toHaveURL(/\/login\?returnTo=/);
  await page.locator('#login-email').fill('account@example.test');
  await page.locator('#login-password').fill('mock-password');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/listings\/new$/);
});

test('invalid password stays on login without verification prompt or automatic email', async ({ page }) => {
  await setup(page, 'USER');
  await page.route('**/api/auth/login', route => route.fulfill({ status: 401, json: { message: 'Invalid credentials' } }));
  await login(page);
  await expect(page.getByRole('alert')).toContainText('Email hoặc mật khẩu chưa đúng');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('link', { name: 'Xác minh email hoặc gửi lại mã' })).toHaveCount(0);
});

test('Google account can request a password email, set a password and sign in without verification', async ({ page }) => {
  await setup(page, 'USER', false);
  let hasPassword = false;
  const user = () => ({ id: 'test-account', name: 'Tài khoản kiểm thử', role: 'USER', joinedAt: '2026-01-01', email: 'account@example.test', emailVerified: true, hasPassword });
  await page.route('**/api/users/me', route => route.fulfill({ json: user() }));
  await page.route('**/api/auth/login', route => route.fulfill({ json: { accessToken: 'mock-access', refreshToken: 'mock-refresh', user: user() } }));
  let requestedEmail = '';
  let reset: Record<string, unknown> | undefined;
  await page.route('**/api/auth/forgot-password', route => {
    requestedEmail = route.request().postDataJSON().email as string;
    return route.fulfill({ json: { message: 'If the account is eligible, an email has been sent' } });
  });
  await page.route('**/api/auth/reset-password', route => {
    reset = route.request().postDataJSON() as Record<string, unknown>;
    hasPassword = true;
    return route.fulfill({ json: { message: 'Password reset; sign in again' } });
  });
  await login(page);
  await page.goto('/profile/settings');
  await expect(page.getByRole('button', { name: 'Đổi mật khẩu', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Tạo mật khẩu', exact: true }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Đã gửi yêu cầu tạo mật khẩu' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Đã gửi yêu cầu', exact: true })).toBeDisabled();
  expect(requestedEmail).toBe('account@example.test');
  await page.goto('/reset-password?token=mock-email-token');
  await page.locator('#reset-password').fill('mock-password');
  await page.locator('#reset-confirmation').fill('mock-password');
  await page.getByRole('button', { name: 'Lưu mật khẩu mới' }).click();
  await expect(page).toHaveURL(/\/login$/);
  expect(reset).toEqual({ token: 'mock-email-token', password: 'mock-password' });
  await page.locator('#login-email').fill('account@example.test');
  await page.locator('#login-password').fill('mock-password');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/profile/settings');
  await expect(page.getByRole('button', { name: 'Tạo mật khẩu', exact: true })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Đổi mật khẩu', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Đổi mật khẩu', exact: true })).toBeVisible();
});

test('password creation request failure permits retry without changing account state', async ({ page }) => {
  await setup(page, 'USER', false);
  let calls = 0;
  await page.route('**/api/auth/forgot-password', route => {
    calls++;
    return route.fulfill(calls === 1 ? { status: 503, json: { message: 'Unavailable' } } : { json: { message: 'Request received' } });
  });
  await login(page);
  await page.goto('/profile/settings');
  const create = page.getByRole('button', { name: 'Tạo mật khẩu', exact: true });
  await create.click();
  await expect(page.getByRole('alert')).toContainText('Chưa thể gửi yêu cầu tạo mật khẩu');
  await expect(create).toBeEnabled();
  await create.click();
  await expect(page.getByRole('button', { name: 'Đã gửi yêu cầu', exact: true })).toBeDisabled();
  expect(calls).toBe(2);
  await expect(page.getByRole('button', { name: 'Đổi mật khẩu', exact: true })).toHaveCount(0);
});

test('password change keeps a rejected session and redirects only after a successful response', async ({ page }) => {
  await setup(page, 'USER');
  let calls = 0; let release!: () => void; let started!: () => void;
  const gate = new Promise<void>(resolve => { release = resolve; });
  const began = new Promise<void>(resolve => { started = resolve; });
  await page.route('**/api/auth/change-password', async route => {
    expect(route.request().method()).toBe('PATCH'); calls++;
    if (calls === 1) { await route.fulfill({ status: 400, json: { message: 'Current password is incorrect' } }); return; }
    started(); await gate;
    await route.fulfill({ json: { message: 'Password changed; sign in again' } });
  });
  await login(page); await expect(page).toHaveURL(/4174\/$/);
  await page.goto('/profile/settings');
  await page.getByRole('button', { name: 'Đổi mật khẩu', exact: true }).click();
  await page.getByLabel('Mật khẩu hiện tại').fill('mock-password');
  await page.getByLabel('Mật khẩu mới', { exact: true }).fill('new-mock-password');
  await page.getByLabel('Xác nhận mật khẩu mới').fill('new-mock-password');
  const save = page.getByRole('button', { name: 'Lưu mật khẩu mới', exact: true });
  await save.click();
  await expect(page.getByRole('alert')).toHaveText('Current password is incorrect');
  await expect(page).toHaveURL(/\/profile\/settings$/);
  expect(await page.evaluate(() => Boolean(sessionStorage.getItem('mamihub-session')))).toBe(true);
  await save.click(); await began;
  await expect(save).toBeDisabled();
  await expect(page).toHaveURL(/\/profile\/settings$/);
  expect(await page.evaluate(() => Boolean(sessionStorage.getItem('mamihub-session')))).toBe(true);
  release();
  await expect(page.getByRole('heading', { name: 'Chào mừng trở lại', exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByLabel('Mật khẩu hiện tại')).toHaveCount(0);
  expect(await page.evaluate(() => sessionStorage.getItem('mamihub-session'))).toBeNull();
  await page.reload(); await expect(page.locator('#login-password')).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  expect(calls).toBe(2);
});
