import { test, expect, type Page } from '@playwright/test';

async function submit(page: Page, actor: string) {
  await page.locator('#login-email').fill(`${actor}@example.test`);
  await page.locator('#login-password').fill('synthetic-password');
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).toHaveURL(/4174\/$/);
}
async function logout(page: Page) {
  await page.getByRole('button', { name: 'Menu tài khoản', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Đăng xuất', exact: true }).click();
  await expect(page).toHaveURL(/\/login(?:\?|$)/);
}
test('same browser A to B isolates cached profile/addresses and deferred A orders without reload', async ({ page }) => {
  let actor = 'A'; let started!: () => void; let release!: () => void;
  const began = new Promise<void>(resolve => { started = resolve; });
  const gate = new Promise<void>(resolve => { release = resolve; });
  await page.route('**/api/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const auth = route.request().headers().authorization ?? '';
    const current = auth.includes('B-access') ? 'B' : 'A';
    let body: unknown = [];
    if (path === '/api/auth/login') {
      actor = String(route.request().postDataJSON().email).startsWith('B@') ? 'B' : 'A';
      body = { accessToken: `${actor}-access`, refreshToken: `${actor}-refresh`, user: { id: actor, name: `Private ${actor}`, email: `${actor}@example.test`, role: 'USER', joinedAt: '2026-01-01' } };
    } else if (path === '/api/users/me') body = { id: current, name: `Private ${current}`, role: 'USER', joinedAt: '2026-01-01' };
    else if (path === '/api/orders' && current === 'A') {
      started(); await gate;
      body = { items: [{ id: 'private-A-order', userId: 'A', address: { phone: 'private-A-phone' }, items: [] }], total: 1, page: 1, limit: 100 };
    } else if (['/api/orders', '/api/products', '/api/users/me/products'].includes(path)) body = { items: [], total: 0, page: 1, limit: 100 };
    else if (path === '/api/cart') body = { items: [], totals: { subtotal: 0, shipping: 0, total: 0 } };
    else if (path === '/api/addresses') body = [{ id: `address-${current}`, userId: current, recipientName: `Recipient ${current}`, phone: `${current}-phone`, address: `${current}-street`, isDefault: true }];
    await route.fulfill({ json: body }).catch(() => { /* Old browser request may have been aborted. */ });
  });
  await page.goto('/login'); await submit(page, 'A'); await began;
  expect(await page.evaluate(() => Object.keys(JSON.parse(sessionStorage.getItem('mamihub-session')!)).sort())).toEqual(['accessToken', 'refreshToken']);
  await logout(page); await submit(page, 'B');
  release();
  await page.getByRole('button', { name: 'Menu tài khoản', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Sổ địa chỉ', exact: true }).click();
  await expect(page.getByText('B-phone', { exact: true })).toBeVisible();
  await expect(page.locator('body')).not.toContainText('A-phone'); await expect(page.locator('body')).not.toContainText('private-A-order');
  expect(await page.evaluate(() => JSON.stringify({ ...sessionStorage, ...localStorage }))).not.toContain('A-phone');
  // Fail recovery while private B data is already mounted; this must revoke UI/state without a reload.
  await page.route('**/api/seller/orders?*', route => route.fulfill({ status: 401, json: { message: 'Revoked session' } }));
  await page.route('**/api/auth/refresh', route => route.fulfill({ status: 401, json: { message: 'Invalid refresh' } }));
  await page.getByRole('button', { name: 'Menu tài khoản', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Đơn đang bán', exact: true }).click();
  await expect(page).toHaveURL(/\/login\?returnTo=%2Fprofile/);
  await expect(page.locator('body')).not.toContainText('B-phone');
  expect(await page.evaluate(() => sessionStorage.getItem('mamihub-session'))).toBeNull();
});

for (const value of ['{broken', JSON.stringify({ accessToken: '', refreshToken: 42 }), JSON.stringify({ accessToken: 'revoked', refreshToken: 'revoked', user: { email: 'old@example.test' } })]) {
  test(`malformed or revoked session fails closed (${value.startsWith('{broken') ? 'JSON' : value.includes('42') ? 'fields' : 'revoked'})`, async ({ page }) => {
    let refreshes = 0;
    await page.addInitScript(value => { sessionStorage.setItem('mamihub-session', value); localStorage.setItem('unrelated-storage', 'keep'); }, value);
    await page.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/api/users/me' || path === '/api/auth/refresh') { if (path.endsWith('/refresh')) refreshes++; return route.fulfill({ status: 401, json: { message: 'Invalid session' } }); }
      return route.fulfill({ json: path === '/api/products' ? { items: [], total: 0, page: 1, limit: 24 } : [] });
    });
    await page.goto('/profile?tab=bought');
    await expect(page).toHaveURL(/\/login\?returnTo=%2Fprofile/);
    expect(await page.evaluate(() => sessionStorage.getItem('mamihub-session'))).toBeNull();
    expect(await page.evaluate(() => localStorage.getItem('unrelated-storage'))).toBe('keep');
    expect(refreshes).toBe(value.includes('revoked') ? 1 : 0);
  });
}
