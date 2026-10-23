import { test, expect } from '@playwright/test';
import { supportEmail, supportMailto } from '../src/lib/supportEmail';
import { FREE_EXCHANGE_ENABLED } from '../src/lib/features';

test.beforeEach(async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ json: new URL(route.request().url()).pathname.endsWith('/products') ? { items: [], total: 0, page: 1, limit: 24 } : [] }));
});

test('support mailbox parser rejects absent/unsafe config and encodes only a single recipient', () => {
  for (const invalid of [undefined, null, '', '  ', 42, 'not-an-email', 'mailto:support@example.test',
    'support@example.test?bcc=other@example.test', 'support@example.test\r\nBcc:other@example.test', 'first@example.test,second@example.test']) {
    expect(supportEmail(invalid)).toBeUndefined();
  }
  const email = supportEmail(' support+help@example.test ');
  expect(email).toBe('support+help@example.test');
  if (!email) throw new Error('Expected valid fixture mailbox');
  const href = supportMailto(email);
  expect(decodeURIComponent(href.slice('mailto:'.length))).toBe('support+help@example.test');
  expect(new URL(href).search).toBe('');
});

test('configured Help and Footer support mailto stay public without sending mail or starting Chat', async ({ page }) => {
  // Sandbox build uses a synthetic PUBLIC mailbox; never a real Gmail.
  const email = 'support@example.test';
  const requests: string[] = [];
  const sockets: string[] = [];
  page.on('request', request => requests.push(request.url()));
  page.on('websocket', socket => sockets.push(socket.url()));
  await page.goto('/help#support');
  await expect(page.locator('#support')).toBeInViewport();
  await expect(page.locator('#support').getByText(email, { exact: true })).toBeVisible();
  const link = page.locator('#support').getByRole('link', { name: 'Gửi email hỗ trợ', exact: true });
  await expect(link).toHaveAttribute('href', supportMailto(email));
  await link.focus(); await expect(link).toBeFocused();
  await expect(page.locator('footer').getByRole('link', { name: /Gửi email hỗ trợ/ })).toHaveAttribute('href', supportMailto(email));
  await expect(page.locator('#support')).toContainText('không đăng nhập hoặc tài khoản bị khóa');
  expect(sockets).toEqual([]);
  expect(requests.filter(url => /socket\.io|\/chats?\b|\/messages\b|send-email|\/support\//.test(url))).toEqual([]);
  expect(await page.evaluate(() => sessionStorage.getItem('mamihub-session'))).toBeNull();
  // Inspect href only: do not launch mail client/send or fabricate inbox verification.
});

test('public information routes, titles, navigation and footer links work without login', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  for (const [path, title] of [['/about', 'Giới thiệu MamiHub'], ['/help', 'Hướng dẫn MamiHub'], ['/faq', 'Câu hỏi thường gặp']]) {
    await page.goto(path);
    await expect(page.getByRole('heading', { name: title, level: 1, exact: true })).toBeVisible();
    await expect(page.getByRole('navigation', { name: 'Thông tin MamiHub' }).locator('[aria-current="page"]')).toHaveAttribute('href', path);
    await expect(page).toHaveTitle(/MamiHub/);
    await page.reload();
    await expect(page.getByRole('heading', { name: title, level: 1, exact: true })).toBeVisible();
  }
  await page.locator('footer').getByRole('link', { name: 'Giới thiệu MamiHub', exact: true }).click();
  await expect(page).toHaveURL(/\/about$/);
  await page.getByRole('navigation', { name: 'Thông tin MamiHub' }).getByRole('link', { name: 'Hướng dẫn sử dụng' }).click();
  await expect(page).toHaveURL(/\/help$/);
  expect(errors).toEqual([]);
});

test('guide links preserve existing anchors and scroll to the readable section', async ({ page }) => {
  await page.goto('/about');
  await page.locator('footer').getByRole('link', { name: 'Hướng dẫn đăng bán', exact: true }).click();
  await expect(page).toHaveURL(/\/help#sell$/);
  await expect(page.locator('#sell')).toBeInViewport();
  await expect.poll(() => page.locator('#sell').evaluate(element => element.getBoundingClientRect().top)).toBeGreaterThan(90);
  const guides = ['buy', 'sell', ...(FREE_EXCHANGE_ENABLED ? ['free'] : []), 'account', 'reports', 'pricing'];
  for (const id of guides) {
    await page.goto('/help#' + id);
    await expect(page.locator('#' + id)).toBeInViewport();
  }
  if (!FREE_EXCHANGE_ENABLED) await expect(page.locator('#free')).toHaveCount(0);
});

test('FAQ is collapsed initially and opens/closes by keyboard', async ({ page }) => {
  await page.goto('/faq');
  const question = page.locator('summary').filter({ hasText: 'Đăng ký bằng Google có dùng mật khẩu MamiHub được không?' });
  const details = page.locator('details').filter({ has: question });
  await expect(details).not.toHaveAttribute('open');
  await question.focus();
  await expect(question).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(details).toHaveAttribute('open', '');
  await expect(details.getByText(/Tạo mật khẩu rồi mở liên kết email/)).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(details).not.toHaveAttribute('open');
});

test('404 offers recovery and static pages work even when the API is unavailable', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 503, json: { message: 'Temporarily unavailable' } }));
  await page.goto('/unknown-page');
  await expect(page.getByRole('heading', { name: 'Không tìm thấy trang' })).toBeVisible();
  await page.getByRole('link', { name: 'Xem cách sử dụng MamiHub' }).click();
  await expect(page.getByRole('heading', { name: 'Hướng dẫn MamiHub', level: 1 })).toBeVisible();
  await page.goto('/about');
  await expect(page.getByRole('heading', { name: 'Giới thiệu MamiHub' })).toBeVisible();
  await page.goto('/faq');
  await expect(page.getByRole('heading', { name: 'Câu hỏi thường gặp', level: 1 })).toBeVisible();
});

test('information pages and 404 fit desktop and mobile widths', async ({ page }, testInfo) => {
  for (const width of [375, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ['/about', '/help', '/faq', '/unknown-page']) {
      await page.goto(path);
      await expect(page.locator('main h1')).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
      if (width === 375 || width === 1440) await page.screenshot({ path: testInfo.outputPath(path.slice(1) + '-' + width + '.png'), fullPage: true });
    }
  }
});
