import { test, expect } from '@playwright/test';
import { canonicalShareUrl, facebookShareUrl } from '../src/lib/socialSharing';

test('share links remove product tracking, preserve seller selection and encode the Facebook URL', () => {
  const origin = 'http://localhost';
  const publicOrigin = 'https://app.example.test';
  const product = canonicalShareUrl('/products/xe-day?fbclid=tracking&utm_source=facebook#gallery', origin, publicOrigin);
  expect(product).toBe('https://app.example.test/products/xe-day');
  expect(canonicalShareUrl('/profile?seller=owner&utm_source=facebook', origin, publicOrigin)).toBe('https://app.example.test/profile?seller=owner');
  expect(canonicalShareUrl('javascript:alert(1)', origin, publicOrigin)).toBe(`${publicOrigin}/`);
  expect(canonicalShareUrl('https://untrusted.example.test', origin, publicOrigin)).toBe(`${publicOrigin}/`);
  const share = new URL(facebookShareUrl(product));
  expect(share.origin).toBe('https://www.facebook.com');
  expect(share.searchParams.get('u')).toBe(product);
  expect([...share.searchParams.keys()]).toEqual(['u']);
});

for (const width of [375, 1440]) {
  test(`public product share dialog works at ${width}px`, async ({ page, context }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/**', route => {
      const path = new URL(route.request().url()).pathname;
      if (path === '/api/products/xe-day') return route.fulfill({ json: {
        id: 'listing-1', slug: 'xe-day', name: 'Xe đẩy cho bé', listingType: 'SALE', status: 'ACTIVE',
        price: 350000, originalPrice: 0, stock: 1, images: ['/assets/images/Tho.png'], imageAlt: 'Xe đẩy',
        description: 'Xe sạch, còn tốt.', condition: 'GOOD', conditionDescription: 'Còn tốt', location: 'Hồ Chí Minh',
        categoryId: 'category-1', sellerId: 'seller-1', createdAt: '2026-10-24T00:00:00Z',
      } });
      return route.fulfill({ json: path === '/api/products' ? { items: [], total: 0, page: 1, limit: 24 } : [] });
    });
    await page.goto('/products/xe-day?fbclid=tracking');
    await page.getByRole('button', { name: 'Chia sẻ bài', exact: true }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    const input = dialog.getByRole('textbox', { name: 'Liên kết chia sẻ' });
    const value = await input.inputValue();
    expect(new URL(value).pathname).toBe('/products/xe-day');
    expect(new URL(value).search).toBe('');
    const link = dialog.getByRole('link', { name: 'Chia sẻ Facebook (mở tab mới)' });
    await expect(link).toHaveAttribute('href', facebookShareUrl(value));
    await expect(link).toHaveAttribute('target', '_blank');
    await expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    await link.focus();
    await expect(link).toBeFocused();
    // Inspect the share destination; do not publish to Facebook during tests.
    await dialog.getByRole('button', { name: 'Sao chép liên kết', exact: true }).click();
    await expect(dialog.getByRole('button', { name: 'Đã sao chép', exact: true })).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(value);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath(`social-sharing-${width}.png`) });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('button', { name: 'Chia sẻ bài', exact: true })).toBeFocused();
    expect(errors).toEqual([]);
  });
}
