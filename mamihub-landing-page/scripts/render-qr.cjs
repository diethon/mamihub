const { chromium } = require('../../mamihub_front-end/node_modules/@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const folder = path.resolve(__dirname, '../public/assets/qr');
(async () => {
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 1200 }, deviceScaleFactor: 2 });
    const svg = fs.readFileSync(path.join(folder, 'mamihub-landing-pink-07-v1.svg')).toString('base64');
    await page.setContent(`<html><body style="margin:0;background:white"><img width="1200" height="1200" alt="MamiHub QR" src="data:image/svg+xml;base64,${svg}"></body></html>`);
    await page.locator('img').evaluate(image => image.decode());
    await page.screenshot({ path: path.join(folder, 'mamihub-landing-pink-07-v1.png'), timeout: 15000 });
    console.log('Rendered 2400x2400 PNG from the self-contained QR SVG');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
