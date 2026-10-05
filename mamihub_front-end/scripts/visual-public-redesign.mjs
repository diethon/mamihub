import { chromium } from 'playwright';
import { mkdir } from 'node:fs/promises';
await mkdir('.cache/redesign', { recursive: true });
const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  const routes = process.argv.slice(2);
  for (const route of routes) {
    for (const width of [390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`http://localhost:5173${route}`);
      await page.getByRole('main').getByRole('heading', { level: 1 }).waitFor();
      await page.getByText('Đang tải giao diện, mẹ chờ một chút nhé...', { exact: true }).waitFor({ state: 'hidden' });
      await page.evaluate(async () => { await document.fonts.ready; await Promise.all(document.getAnimations().filter(animation => animation.effect?.getTiming().iterations !== Infinity).map(animation => animation.finished.catch(() => {}))); });
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      if (overflow) throw new Error(`Overflow ${route} ${width}`);
      await page.screenshot({ path: `.cache/redesign/${route.split('?')[0].replace(/[^a-z0-9]/gi, '-')}-${width}.png` });
      if (route === '/products') { await page.getByRole('contentinfo').scrollIntoViewIfNeeded(); await page.screenshot({ path: `.cache/redesign/footer-${width}.png` }); }
      console.log(JSON.stringify({ route: route.split('?')[0], width, overflow }));
    }
  }
} finally { await browser.close(); }