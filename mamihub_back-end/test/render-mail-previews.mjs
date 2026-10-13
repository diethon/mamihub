// Manual visual QA only. Synthetic data, no SMTP calls or database access.
// Run npm run build first; uses the project's existing frontend Playwright installation.
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { chromium } from '../../mamihub_front-end/node_modules/playwright/index.mjs';
import { verificationEmail, resetPasswordEmail, orderEmail } from '../dist/modules/mail/mail.templates.js';

const directory = resolve('.temp/mail-previews');
await mkdir(directory, { recursive: true });
const data = { name: 'Minh Anh', orderId: 'MH-MINH-HOA-20261008', createdAt: new Date('2026-10-08T14:30:00Z'), paymentMethod: 'COD',
  items: [{ productName: 'Xe đẩy cho bé, đầy đủ phụ kiện', quantity: 1, unitPrice: 900000 }, { productName: 'Áo liền thân cotton cho bé', quantity: 2, unitPrice: 120000 }],
  subtotal: 1140000, shipping: 60000, discountAmount: 57000, total: 1143000, url: 'https://mamihub.example/orders/MH-MINH-HOA-20261008' };
const templates = {
  otp: verificationEmail('314159', '15m'),
  reset: resetPasswordEmail('https://mamihub.example/reset-password?token=preview-not-a-real-token', '1h'),
  buyer: orderEmail(data, 'BUYER'),
  seller: orderEmail({ ...data, name: 'Mẹ Bảo', items: [data.items[0]], subtotal: 900000, shipping: 30000, discountAmount: 45000, total: 885000,
    url: 'https://mamihub.example/profile?tab=orders' }, 'SELLER'),
};
const browser = await chromium.launch({ headless: true });
try {
  for (const [name, template] of Object.entries(templates)) {
    const html = template.html.replace(/<body([^>]*)>/, '<body$1><div style="padding:10px;text-align:center;font:12px Arial;color:#64748B">BẢN XEM TRƯỚC · DỮ LIỆU MINH HOẠ · CHƯA GỬI EMAIL</div>');
    await writeFile(resolve(directory, `${name}.html`), html, 'utf8');
    for (const width of [375, 780]) {
      const page = await browser.newPage({ viewport: { width, height: 900 } });
      await page.route('**/*', route => route.abort());
      await page.setContent(html);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)) throw new Error(`Email ${name} overflows at ${width}px`);
      await page.screenshot({ path: resolve(directory, `${name}-${width}.png`), fullPage: true });
      await page.close();
    }
  }
  console.log(`Rendered 4 email templates at 375px and 780px: ${directory}`);
} finally { await browser.close(); }
