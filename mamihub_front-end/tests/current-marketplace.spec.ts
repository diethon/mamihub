import { test, expect } from '@playwright/test';

for (const width of [375, 1440]) {
  test(`current marketplace hides free exchange throughout navigation at ${width}px`, async ({ page }, info) => {
    await page.setViewportSize({ width, height: 900 });
    const searches: URLSearchParams[] = [];
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/api/**', route => {
      const url = new URL(route.request().url());
      if (url.pathname === '/api/products') {
        searches.push(url.searchParams);
        return route.fulfill({ json: { items: [], total: 0, page: 1, limit: 24 } });
      }
      return route.fulfill({ json: [] });
    });
    await page.goto('/');
    await expect(page.locator('.mamihub-header')).toBeVisible();
    await expect.poll(() => searches.length).toBeGreaterThan(0);
    await expect(page.locator('a[href="/giveaway"]')).toHaveCount(0);
    await expect(page.getByText(/Chợ 0đ|Cho tặng 0đ|Trao tặng 0đ/, { exact: true })).toHaveCount(0);
    await page.goto('/giveaway');
    await expect(page).toHaveURL(/\/products$/);
    await expect.poll(() => searches.at(-1)?.get('listingType')).toBe('SALE');
    await expect(page.getByLabel('Loại tin', { exact: true }).locator('option[value="FREE_EXCHANGE"]')).toHaveCount(0);
    await page.goto('/help');
    await expect(page.getByRole('heading', { name: 'Hướng dẫn MamiHub', exact: true })).toBeVisible();
    await expect(page.locator('#free')).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    expect(errors).toEqual([]);
    await page.screenshot({ path: info.outputPath(`current-marketplace-${width}.png`), fullPage: true });
  });
}
