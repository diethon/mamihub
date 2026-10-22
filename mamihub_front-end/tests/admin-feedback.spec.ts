import { test, expect, type Page } from '@playwright/test';

async function setup(page: Page, role = 'ADMIN') {
  await page.addInitScript(() => sessionStorage.setItem('mamihub-session', JSON.stringify({ accessToken: 'mock-access', refreshToken: 'mock-refresh' })));
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/users/me') return route.fulfill({ json: { id: 'qa', name: 'QA Admin', email: 'qa@example.test', role, suspended: false, joinedAt: '2026-10-01T00:00:00Z' } });
    if (path === '/api/admin/stats') return route.fulfill({ json: { users: 1, listings: 0, orders: 0, pendingReports: 0, pendingListings: 0 } });
    return route.fulfill({ json: { items: [], total: 0, page: 1, limit: 20 } });
  });
}

test('admin can read paginated feedback safely and refresh it', async ({ page }, info) => {
  await setup(page);
  const pages: number[] = [];
  await page.route('**/api/admin/feedback?*', async route => {
    const current = Number(new URL(route.request().url()).searchParams.get('page'));
    pages.push(current);
    await route.fulfill({ json: { items: [{ id: String(current), email: 'visitor@example.test', name: 'Khách thử nghiệm', role: 'Mẹ', category: 'Giao diện', rating: 5, feedback: current === 1 ? '<img src=x onerror=alert(1)> Góp ý an toàn' : 'Góp ý trang thứ hai', createdAt: '2026-10-22T10:00:00Z' }], total: 21, page: current, limit: 20 } });
  });
  await page.goto('/admin/feedback');
  await expect(page.getByRole('heading', { name: 'Góp ý từ người dùng' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Góp ý', exact: true })).toHaveAttribute('aria-current', 'page');
  await expect(page.getByText('<img src=x onerror=alert(1)> Góp ý an toàn', { exact: true })).toBeVisible();
  await expect(page.locator('table img')).toHaveCount(0);
  await expect(page.getByText('5/5 sao')).toBeVisible();
  await page.getByRole('button', { name: 'Sau', exact: true }).click();
  await expect(page.getByText('Góp ý trang thứ hai')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sau', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Làm mới', exact: true }).click();
  await expect.poll(() => pages.filter(value => value === 2).length).toBe(2);
  await page.screenshot({ path: info.outputPath('admin-feedback-desktop.png'), fullPage: true });
});

test('empty feedback is explained and mobile menu remains usable', async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await page.goto('/admin/feedback');
  await expect(page.getByText('Chưa có góp ý', { exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Mở điều hướng quản trị' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.getByRole('link', { name: 'Góp ý', exact: true }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.screenshot({ path: info.outputPath('admin-feedback-mobile.png'), fullPage: true });
});

test('feedback fetch failure offers a working retry', async ({ page }) => {
  await setup(page);
  let failing = true;
  await page.route('**/api/admin/feedback?*', route => route.fulfill(failing ? { status: 500, json: { message: 'QA temporary error' } } : { json: { items: [], total: 0, page: 1, limit: 20 } }));
  await page.goto('/admin/feedback');
  await expect(page.getByRole('alert')).toBeVisible();
  failing = false;
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await expect(page.getByText('Chưa có góp ý', { exact: true })).toBeVisible();
});

test('USER cannot enter feedback admin page or request its API', async ({ page }) => {
  await setup(page, 'USER');
  let requested = false;
  page.on('request', request => { if (new URL(request.url()).pathname === '/api/admin/feedback') requested = true; });
  await page.goto('/admin/feedback');
  await expect(page.getByRole('heading', { name: 'Không có quyền truy cập quản trị' })).toBeVisible();
  expect(requested).toBe(false);
});
