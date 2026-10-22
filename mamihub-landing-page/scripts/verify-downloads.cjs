const { chromium, expect } = require('../../mamihub_front-end/node_modules/@playwright/test');
const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const base = process.env.LANDING_TEST_URL || 'http://127.0.0.1:5176/';
const local = new URL(base).hostname === '127.0.0.1';
const output = path.resolve(__dirname, '../../.tmp/apk-qr-release');
fs.mkdirSync(output, { recursive: true });
const digest = file => createHash('sha256').update(fs.readFileSync(file)).digest('hex');

(async () => {
  const browser = await chromium.launch();
  const report = { base, localDownloadIntercept: local, views: [] };
  try {
    const response = await fetch(new URL('/downloads/android-release.json', base));
    assert.equal(response.status, 200);
    const release = await response.json();
    assert.equal(release.channel, 'preview');
    assert.equal(release.bytes, 18891737);
    assert.equal(release.url, 'https://mamihub.shop/downloads/MamiHub-1.0.0-debug.apk');
    report.release = release;
    if (!local) {
      const headers = await fetch(release.url, { method: 'HEAD' });
      assert.equal(headers.status, 200);
      assert.equal(headers.headers.get('content-type'), 'application/vnd.android.package-archive');
      assert.match(headers.headers.get('content-disposition'), /attachment/);
      assert.equal(Number(headers.headers.get('content-length')), release.bytes);
      const missing = await fetch(new URL('/downloads/does-not-exist.apk', base), { method: 'HEAD' });
      assert.equal(missing.status, 404, 'Missing APK must not serve landing HTML');
      const range = await fetch(release.url, { headers: { Range: 'bytes=0-31' } });
      assert.equal(range.status, 206);
      assert.equal((await range.arrayBuffer()).byteLength, 32);
      report.http = { apk: 200, missing: 404, range: 206, attachment: true, contentLength: release.bytes };
    }
    for (const width of [390, 1440]) {
      const context = await browser.newContext({ viewport: { width, height: 900 }, hasTouch: width < 1080 });
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      if (local) {
        await page.route(release.url, route => route.fulfill({
          path: path.resolve(__dirname, '../public/downloads', release.filename),
          contentType: 'application/vnd.android.package-archive',
          headers: { 'content-disposition': 'attachment' },
        }));
      }
      await page.goto(base);
      await page.getByRole('button', { name: 'Tải ứng dụng', exact: true }).click();
      const dialog = page.getByRole('dialog');
      await expect(dialog).toContainText('Bản cài thử MamiHub 1.0.0');
      const link = dialog.getByRole('link', { name: 'Tải ứng dụng Android' });
      await expect(link).toHaveAttribute('href', release.url);
      await page.screenshot({ path: path.join(output, `download-dialog-${local ? 'local' : 'live'}-${width}.png`) });
      async function checkDownload(action, label) {
        const waiting = page.waitForEvent('download', { timeout: 30000 });
        await action();
        const download = await waiting;
        const temporary = path.join(output, `${label}-${width}.apk`);
        await download.saveAs(temporary);
        assert.equal(download.suggestedFilename(), release.filename);
        assert.equal(fs.statSync(temporary).size, release.bytes);
        assert.equal(digest(temporary), release.sha256);
        fs.unlinkSync(temporary);
      }
      await checkDownload(() => link.click(), 'modal');
      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await page.locator('#download').scrollIntoViewIfNeeded();
      await expect(page.locator('.download-copy small')).toContainText('Bản cài thử 1.0.0');
      await checkDownload(() => page.locator('#download').getByRole('button', { name: 'Tải ứng dụng Android' }).click(), 'section');
      assert.equal(await page.evaluate(() => Math.max(0, document.documentElement.scrollWidth - innerWidth)), 0);
      assert.deepEqual(errors, []);
      report.views.push({ width, modalDownload: true, sectionDownload: true, filenameAndSha256: true, overflow: 0, errors });
      await context.close();
    }
    console.log('PASS preview APK modal/section downloads at 390/1440, filename/bytes/SHA256' + (local ? ' (intercepted local APK)' : ', production MIME/attachment/206/404'));
  } finally {
    fs.writeFileSync(path.join(output, `${local ? 'local' : 'live'}-downloads.json`), JSON.stringify(report, null, 2));
    await browser.close();
  }
})().catch(error => { console.error(error); process.exitCode = 1; });
